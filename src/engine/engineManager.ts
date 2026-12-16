import { Chess, type PieceSymbol } from 'chess.js';
import { detectOpening } from '../data/openings';
import type {
  EngineId,
  GameReviewSummary,
  MoveClassification,
  PvLine,
  ReviewedMove,
} from '../types/chess';
import { analyzeWithLocalJsEngine } from './tacticalEngine';

export const ENGINE_METADATA: Record<
  EngineId,
  { name: string; badge: string; description: string }
> = {
  'stockfish-wasm': {
    name: 'Stockfish 19 NNUE (WASM)',
    badge: '3190 ELO • WebAssembly',
    description: 'Engine WebAssembly mạng nơ-ron NNUE tốc độ cao, chuẩn phân tích chuyên nghiệp.',
  },
  'stockfish-asm': {
    name: 'Stockfish 19 Classic (ASM.js)',
    badge: '3050 ELO • Pure JS Worker',
    description: 'Bản biên dịch JavaScript thuần tương thích tuyệt đối với mọi trình duyệt.',
  },
  'wukong-js': {
    name: 'Wukong Tactical JS',
    badge: 'Chiến thuật sắc bén',
    description: 'Engine alpha-beta ưu tiên tấn công Vua, đòn phối hợp và mở đường.',
  },
  'human-coach': {
    name: 'Human-Style Coach',
    badge: 'Huấn luyện thế trận',
    description: 'Đánh giá cân bằng cấu trúc tốt, cặp Tượng và kiểm soát trung tâm giống kỳ thủ thực chiến.',
  },
};

const PIECE_WORTH: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

function uciListToSanList(fen: string, uciMoves: string[]): string[] {
  const temp = new Chess(fen);
  const out: string[] = [];
  for (const uci of uciMoves.slice(0, 7)) {
    if (uci.length < 4) break;
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length > 4 ? uci[4] : undefined;
    try {
      const m = temp.move({ from, to, promotion });
      if (!m) break;
      out.push(m.san);
    } catch {
      break;
    }
  }
  return out;
}

/** Standard Lichess/Chess win probability [0..100] for White from centipawn score */
export function cpToWhiteWinProb(cp: number, mate: number | null): number {
  if (mate !== null) {
    return mate > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

function moveAccuracyFromWinLoss(winProbLoss: number): number {
  if (winProbLoss <= 0) return 100;
  const raw = 103.1668 * Math.exp(-0.04354 * winProbLoss) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

function countMaterial(chess: Chess, color: 'w' | 'b'): number {
  let total = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.color === color) {
        total += PIECE_WORTH[sq.type];
      }
    }
  }
  return total;
}

function buildMoveExplanation(
  cls: MoveClassification,
  playedSan: string,
  bestSan: string,
  cpLoss: number,
  mateAfter: number | null,
  moverColor: 'w' | 'b'
): string {
  if (mateAfter !== null) {
    const moverDeliversMate = (moverColor === 'w' && mateAfter > 0) || (moverColor === 'b' && mateAfter < 0);
    if (moverDeliversMate) {
      return Math.abs(mateAfter) <= 1
        ? `Chiếu hết trực tiếp hoặc dẫn tới đòn kết liễu không thể chống đỡ!`
        : `Tìm ra chuỗi chiếu hết cưỡng bức sau ${Math.abs(mateAfter)} nước!`;
    }
    return `Nước đi này để đối phương có chuỗi chiếu hết trong ${Math.abs(mateAfter)} nước. Nên chơi ${bestSan}.`;
  }

  switch (cls) {
    case 'brilliant':
      return `Nước thí quân thiên tài (${playedSan})!! Hy sinh chất/quân để giành ưu thế chiến thuật áp đảo.`;
    case 'great':
      return `Nước đi xuất sắc duy nhất giữ vững hoặc xoay chuyển cục diện phức tạp!`;
    case 'best':
      return `Nước đi tối ưu nhất theo tính toán của Engine (${playedSan}).`;
    case 'excellent':
      return `Nước đi rất chuẩn xác, duy trì trọn vẹn thế trận (chỉ lệch ${(cpLoss / 100).toFixed(2)} tốt so với ${bestSan}).`;
    case 'good':
      return `Nước đi hợp lý; phương án mạnh hơn một chút là ${bestSan}.`;
    case 'book':
      return `Nước đi lý thuyết chuẩn trong sách khai cuộc.`;
    case 'inaccuracy':
      return `Hơi thiếu chính xác (-${(cpLoss / 100).toFixed(2)}). Nước ${bestSan} kiểm soát thế trận tốt hơn.`;
    case 'mistake':
      return `Sai lầm đánh mất ưu thế đáng kể (-${(cpLoss / 100).toFixed(2)}). Nên chơi ${bestSan}.`;
    case 'blunder':
      return `Nước đi nghiêm trọng (Blunder -${(cpLoss / 100).toFixed(2)})! Bỏ lỡ ${bestSan} và làm sụp đổ thế cờ.`;
  }
}

export class MultiEngineController {
  private worker: Worker | null = null;
  private activeWorkerEngine: 'stockfish-wasm' | 'stockfish-asm' | null = null;
  private readyPromise: Promise<void> | null = null;
  private lineListeners = new Set<(line: string) => void>();

  private ensureWorker(engine: 'stockfish-wasm' | 'stockfish-asm'): Promise<void> {
    if (this.worker && this.activeWorkerEngine === engine && this.readyPromise) {
      return this.readyPromise;
    }

    this.terminate();
    const relPath =
      engine === 'stockfish-wasm'
        ? './engine/stockfish-19-lite-single.js'
        : './engine/stockfish-19-asm.js';
    const scriptUrl = new URL(relPath, window.location.href).toString();

    const worker = new Worker(scriptUrl);
    this.worker = worker;
    this.activeWorkerEngine = engine;

    worker.onmessage = (ev: MessageEvent<string>) => {
      const text = typeof ev.data === 'string' ? ev.data : String(ev.data);
      for (const listener of this.lineListeners) {
        listener(text);
      }
    };

    this.readyPromise = new Promise<void>((resolve) => {
      const onInit = (line: string) => {
        if (line.includes('uciok')) {
          worker.postMessage('isready');
        } else if (line.includes('readyok')) {
          this.lineListeners.delete(onInit);
          resolve();
        }
      };
      this.lineListeners.add(onInit);
      worker.postMessage('uci');
    });

    return this.readyPromise;
  }

  public stop(): void {
    if (this.worker) {
      this.worker.postMessage('stop');
    }
  }

  public terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.activeWorkerEngine = null;
    this.readyPromise = null;
    this.lineListeners.clear();
  }

  public async analyzePosition(options: {
    fen: string;
    engine: EngineId;
    depth: number;
    multiPv: number;
    limitStrength?: boolean;
    elo?: number;
    onUpdate?: (lines: PvLine[], currentDepth: number) => void;
    signal?: AbortSignal;
  }): Promise<PvLine[]> {
    const {
      fen,
      engine,
      depth,
      multiPv,
      limitStrength = false,
      elo = 2400,
      onUpdate,
      signal,
    } = options;

    const verifyChess = new Chess(fen);
    if (verifyChess.isGameOver()) {
      onUpdate?.([], 0);
      return [];
    }

    if (engine === 'wukong-js' || engine === 'human-coach') {
      const lines = analyzeWithLocalJsEngine(fen, depth, multiPv, engine);
      onUpdate?.(lines, lines[0]?.depth ?? 2);
      return lines;
    }

    await this.ensureWorker(engine);
    if (signal?.aborted || !this.worker) return [];

    const worker = this.worker;
    const stmColor = verifyChess.turn();
    worker.postMessage('stop');

    await new Promise<void>((resolve) => {
      const waitReady = (line: string) => {
        if (line.includes('readyok')) {
          this.lineListeners.delete(waitReady);
          resolve();
        }
      };
      this.lineListeners.add(waitReady);
      worker.postMessage(`setoption name MultiPV value ${Math.max(1, Math.min(5, multiPv))}`);
      if (limitStrength) {
        const clampedElo = Math.max(1320, Math.min(3190, elo));
        worker.postMessage('setoption name UCI_LimitStrength value true');
        worker.postMessage(`setoption name UCI_Elo value ${clampedElo}`);
      } else {
        worker.postMessage('setoption name UCI_LimitStrength value false');
      }
      worker.postMessage('isready');
    });

    if (signal?.aborted) return [];

    return new Promise<PvLine[]>((resolve) => {
      const pvMap = new Map<number, PvLine>();
      let highestDepth = 0;

      const cleanup = () => {
        this.lineListeners.delete(onEngineLine);
        signal?.removeEventListener('abort', onAbort);
      };

      const onAbort = () => {
        worker.postMessage('stop');
        cleanup();
        resolve(Array.from(pvMap.values()).sort((a, b) => a.multipv - b.multipv));
      };

      signal?.addEventListener('abort', onAbort, { once: true });

      const onEngineLine = (line: string) => {
        if (line.startsWith('info ') && line.includes(' pv ') && line.includes(' score ')) {
          const depthMatch = line.match(/\bdepth\s+(\d+)/);
          const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
          const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
          const pvMatch = line.match(/\bpv\s+(.+)$/);

          if (!depthMatch || !scoreMatch || !pvMatch) return;

          const curDepth = Number(depthMatch[1]);
          const mpv = multipvMatch ? Number(multipvMatch[1]) : 1;
          const scoreType = scoreMatch[1];
          const rawVal = Number(scoreMatch[2]);

          let scoreCp = 0;
          let mate: number | null = null;
          if (scoreType === 'cp') {
            scoreCp = stmColor === 'w' ? rawVal : -rawVal;
          } else {
            mate = stmColor === 'w' ? rawVal : -rawVal;
            scoreCp = mate > 0 ? 29000 - Math.abs(mate) * 10 : -29000 + Math.abs(mate) * 10;
          }

          const pvUci = pvMatch[1].trim().split(/\s+/);
          const firstMove = pvUci[0] ?? '';
          if (firstMove.length < 4) return;

          const pvSan = uciListToSanList(fen, pvUci);
          pvMap.set(mpv, {
            multipv: mpv,
            depth: curDepth,
            scoreCp,
            mate,
            pvUci,
            pvSan,
            from: firstMove.slice(0, 2),
            to: firstMove.slice(2, 4),
          });

          if (curDepth >= highestDepth) {
            highestDepth = curDepth;
            const ordered = Array.from(pvMap.values()).sort((a, b) => a.multipv - b.multipv);
            onUpdate?.(ordered, highestDepth);
          }
        } else if (line.startsWith('bestmove ')) {
          cleanup();
          const ordered = Array.from(pvMap.values()).sort((a, b) => a.multipv - b.multipv);
          resolve(ordered);
        }
      };

      this.lineListeners.add(onEngineLine);
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${Math.max(4, Math.min(22, depth))}`);
    });
  }

  public async pickBotMove(
    fen: string,
    engine: EngineId,
    targetElo: number
  ): Promise<{ from: string; to: string; promotion?: string } | null> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) return null;

    const searchDepth =
      targetElo < 1000 ? 4 : targetElo < 1500 ? 7 : targetElo < 2100 ? 10 : 14;
    const candidateCount = targetElo < 1400 ? 4 : targetElo < 2000 ? 2 : 1;

    const lines = await this.analyzePosition({
      fen,
      engine,
      depth: searchDepth,
      multiPv: candidateCount,
      limitStrength: targetElo < 2850,
      elo: targetElo,
    });

    if (lines.length === 0 || lines[0].pvUci.length === 0) {
      const legal = chess.moves({ verbose: true });
      if (legal.length === 0) return null;
      const pick = legal[Math.floor(Math.random() * legal.length)];
      return { from: pick.from, to: pick.to, promotion: pick.promotion };
    }

    // Human-like noise for sub-1400 Elo ratings
    let chosenIdx = 0;
    if (targetElo < 1100 && lines.length > 1 && Math.random() < 0.48) {
      chosenIdx = Math.min(lines.length - 1, 1 + Math.floor(Math.random() * (lines.length - 1)));
    } else if (targetElo < 1550 && lines.length > 1 && Math.random() < 0.24) {
      chosenIdx = 1;
    }

    const uci = lines[chosenIdx].pvUci[0];
    return {
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined,
    };
  }

  public async runFullGameReview(options: {
    fens: string[];
    sanHistory: string[];
    engine: EngineId;
    reviewDepth: number;
    onProgress?: (completed: number, total: number) => void;
    signal?: AbortSignal;
  }): Promise<GameReviewSummary | null> {
    const { fens, sanHistory, engine, reviewDepth, onProgress, signal } = options;
    if (sanHistory.length === 0 || fens.length < 2) return null;

    const totalPositions = fens.length;
    const positionEvals: Array<{
      scoreCp: number;
      mate: number | null;
      bestUci: string;
      secondScoreCp: number | null;
    }> = [];

    for (let i = 0; i < totalPositions; i++) {
      if (signal?.aborted) return null;
      const fen = fens[i];
      const posChess = new Chess(fen);

      if (posChess.isCheckmate()) {
        const matedTurn = posChess.turn();
        const mateVal = matedTurn === 'w' ? -1 : 1;
        positionEvals.push({
          scoreCp: mateVal > 0 ? 29000 : -29000,
          mate: mateVal,
          bestUci: '',
          secondScoreCp: null,
        });
      } else if (posChess.isDraw()) {
        positionEvals.push({
          scoreCp: 0,
          mate: null,
          bestUci: '',
          secondScoreCp: null,
        });
      } else {
        const pvs = await this.analyzePosition({
          fen,
          engine,
          depth: reviewDepth,
          multiPv: 2,
          limitStrength: false,
          signal,
        });

        if (signal?.aborted) return null;

        const top = pvs[0];
        const second = pvs[1];
        positionEvals.push({
          scoreCp: top?.scoreCp ?? 0,
          mate: top?.mate ?? null,
          bestUci: top?.pvUci[0] ?? '',
          secondScoreCp: second ? second.scoreCp : null,
        });
      }

      onProgress?.(i + 1, totalPositions);
    }

    const emptyCounts = (): Record<MoveClassification, number> => ({
      brilliant: 0,
      great: 0,
      best: 0,
      excellent: 0,
      good: 0,
      book: 0,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    });

    const counts = { w: emptyCounts(), b: emptyCounts() };
    const whiteMoveAccs: number[] = [];
    const blackMoveAccs: number[] = [];
    const reviewedMoves: ReviewedMove[] = [];

    const replay = new Chess(fens[0]);

    for (let i = 0; i < sanHistory.length; i++) {
      const san = sanHistory[i];
      const beforeEval = positionEvals[i];
      const afterEval = positionEvals[i + 1];

      const matWhiteBefore = countMaterial(replay, 'w');
      const matBlackBefore = countMaterial(replay, 'b');

      let bestMoveSan = san;
      if (beforeEval.bestUci.length >= 4) {
        const tmp = new Chess(fens[i]);
        try {
          const bm = tmp.move({
            from: beforeEval.bestUci.slice(0, 2),
            to: beforeEval.bestUci.slice(2, 4),
            promotion: beforeEval.bestUci.length > 4 ? beforeEval.bestUci[4] : undefined,
          });
          if (bm) bestMoveSan = bm.san;
        } catch {
          bestMoveSan = san;
        }
      }

      const playedMove = replay.move(san);
      const mover = playedMove.color;
      const uci = `${playedMove.from}${playedMove.to}${playedMove.promotion ?? ''}`;

      const matWhiteAfter = countMaterial(replay, 'w');
      const matBlackAfter = countMaterial(replay, 'b');

      const whiteWinBefore = cpToWhiteWinProb(beforeEval.scoreCp, beforeEval.mate);
      const whiteWinAfter = cpToWhiteWinProb(afterEval.scoreCp, afterEval.mate);

      const moverWinBefore = mover === 'w' ? whiteWinBefore : 100 - whiteWinBefore;
      const moverWinAfter = mover === 'w' ? whiteWinAfter : 100 - whiteWinAfter;
      const winLoss = Math.max(0, moverWinBefore - moverWinAfter);

      const moverCpBefore = mover === 'w' ? beforeEval.scoreCp : -beforeEval.scoreCp;
      const moverCpAfter = mover === 'w' ? afterEval.scoreCp : -afterEval.scoreCp;
      const cpLoss = Math.max(0, Math.min(1200, moverCpBefore - moverCpAfter));

      const acc = moveAccuracyFromWinLoss(winLoss);
      if (mover === 'w') whiteMoveAccs.push(acc);
      else blackMoveAccs.push(acc);

      const openingAtPly = detectOpening(sanHistory.slice(0, i + 1));
      const isBookMove = i < 14 && openingAtPly.isExactBookPly && winLoss < 4.5;
      const isBestEngineMove = uci === beforeEval.bestUci || winLoss <= 0.6;

      // Detect genuine tactical piece sacrifice that holds or wins
      const moverMatDelta =
        mover === 'w'
          ? matWhiteAfter - matWhiteBefore
          : matBlackAfter - matBlackBefore;
      const oppMatLost =
        mover === 'w'
          ? matBlackBefore - matBlackAfter
          : matWhiteBefore - matWhiteAfter;

      // Check if destination square is attacked by opponent and insufficiently defended (piece offered)
      let offeredSacrifice = false;
      if (!replay.isCheckmate() && PIECE_WORTH[playedMove.piece] >= 3 && oppMatLost < PIECE_WORTH[playedMove.piece]) {
        const oppReplies = replay.moves({ verbose: true });
        const canCaptureSacrificedPiece = oppReplies.some(
          (r) => r.to === playedMove.to && PIECE_WORTH[r.piece] <= PIECE_WORTH[playedMove.piece]
        );
        if (canCaptureSacrificedPiece && moverMatDelta <= 1) {
          offeredSacrifice = true;
        }
      }

      // Gap between #1 PV and #2 PV to detect "only move" (Great Move)
      let onlyGoodMoveGap = 0;
      if (beforeEval.secondScoreCp !== null) {
        const secondWhiteWin = cpToWhiteWinProb(beforeEval.secondScoreCp, null);
        const secondMoverWin = mover === 'w' ? secondWhiteWin : 100 - secondWhiteWin;
        onlyGoodMoveGap = moverWinBefore - secondMoverWin;
      }

      let classification: MoveClassification;
      if (isBookMove) {
        classification = 'book';
      } else if (offeredSacrifice && winLoss <= 3.0 && moverWinAfter >= 52) {
        classification = 'brilliant';
      } else if (isBestEngineMove && onlyGoodMoveGap >= 14 && moverWinAfter >= 40) {
        classification = 'great';
      } else if (isBestEngineMove) {
        classification = 'best';
      } else if (winLoss <= 3.2) {
        classification = 'excellent';
      } else if (winLoss <= 7.5) {
        classification = 'good';
      } else if (winLoss <= 14.5) {
        classification = 'inaccuracy';
      } else if (winLoss <= 25.5) {
        classification = 'mistake';
      } else {
        classification = 'blunder';
      }

      counts[mover][classification]++;

      reviewedMoves.push({
        ply: i + 1,
        moveNumber: Math.floor(i / 2) + 1,
        san,
        uci,
        from: playedMove.from,
        to: playedMove.to,
        color: mover,
        fenBefore: fens[i],
        fenAfter: fens[i + 1],
        evalBeforeCp: beforeEval.scoreCp,
        evalAfterCp: afterEval.scoreCp,
        mateBefore: beforeEval.mate,
        mateAfter: afterEval.mate,
        bestMoveUci: beforeEval.bestUci,
        bestMoveSan,
        winProbBefore: moverWinBefore,
        winProbAfter: moverWinAfter,
        cpLoss,
        classification,
        explanation: buildMoveExplanation(
          classification,
          san,
          bestMoveSan,
          cpLoss,
          afterEval.mate,
          mover
        ),
      });
    }

    const avg = (arr: number[]) =>
      arr.length === 0 ? 100 : arr.reduce((sum, v) => sum + v, 0) / arr.length;

    const whiteAccuracy = Number(avg(whiteMoveAccs).toFixed(1));
    const blackAccuracy = Number(avg(blackMoveAccs).toFixed(1));

    const estimatePerformanceElo = (acc: number, sideCounts: Record<MoveClassification, number>) => {
      const base = 750 + Math.pow(acc / 100, 2.35) * 2150;
      const bonus = sideCounts.brilliant * 65 + sideCounts.great * 30 - sideCounts.blunder * 55;
      return Math.round(Math.max(600, Math.min(3100, base + bonus)));
    };

    const fullOpening = detectOpening(sanHistory);

    return {
      whiteAccuracy,
      blackAccuracy,
      whiteEstimatedElo: estimatePerformanceElo(whiteAccuracy, counts.w),
      blackEstimatedElo: estimatePerformanceElo(blackAccuracy, counts.b),
      openingName: fullOpening.name,
      eco: fullOpening.eco,
      counts,
      moves: reviewedMoves,
    };
  }
}

export const sharedEngineController = new MultiEngineController();
