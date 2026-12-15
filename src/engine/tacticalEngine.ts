import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type { PvLine } from '../types/chess';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  12, 12, 22, 32, 32, 22, 12, 12,
  6, 6, 12, 27, 27, 12, 6, 6,
  0, 0, 4, 24, 24, 4, 0, 0,
  5, -4, -8, 2, 2, -8, -4, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 4, 4, 0, -20, -40,
  -30, 4, 12, 16, 16, 12, 4, -30,
  -30, 6, 16, 22, 22, 16, 6, -30,
  -30, 4, 16, 22, 22, 16, 4, -30,
  -30, 6, 12, 16, 16, 12, 6, -30,
  -40, -20, 0, 6, 6, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 4, 0, 0, 0, 0, 4, -10,
  -10, 8, 8, 12, 12, 8, 8, -10,
  -10, 4, 12, 14, 14, 12, 4, -10,
  -10, 6, 8, 14, 14, 8, 6, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST = [
  0, 0, 2, 4, 4, 2, 0, 0,
  8, 12, 12, 12, 12, 12, 12, 8,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  0, 0, 2, 8, 8, 2, 0, 0,
];

const QUEEN_PST = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 2, 0, 0, 0, 0, -10,
  -10, 2, 6, 6, 6, 6, 2, -10,
  -5, 0, 6, 8, 8, 6, 0, -5,
  0, 0, 6, 8, 8, 6, 0, -5,
  -10, 4, 6, 6, 6, 6, 2, -10,
  -10, 0, 4, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const KING_MID_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 32, 12, 0, 0, 12, 32, 20,
];

function getPst(piece: PieceSymbol, idx: number): number {
  switch (piece) {
    case 'p':
      return PAWN_PST[idx];
    case 'n':
      return KNIGHT_PST[idx];
    case 'b':
      return BISHOP_PST[idx];
    case 'r':
      return ROOK_PST[idx];
    case 'q':
      return QUEEN_PST[idx];
    case 'k':
      return KING_MID_PST[idx];
  }
}

export function evaluateStaticWhiteCp(
  chess: Chess,
  aggressiveMode: boolean
): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -29000 : 29000;
  }
  if (chess.isDraw()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const base = PIECE_VALUES[sq.type];
      const pstIdx = sq.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const positional = getPst(sq.type, pstIdx) * (aggressiveMode ? 1.22 : 1.0);

      if (sq.color === 'w') {
        score += base + positional;
        if (sq.type === 'b') whiteBishops++;
      } else {
        score -= base + positional;
        if (sq.type === 'b') blackBishops++;
      }
    }
  }

  if (whiteBishops >= 2) score += 32;
  if (blackBishops >= 2) score -= 32;

  if (aggressiveMode && chess.inCheck()) {
    score += chess.turn() === 'w' ? -25 : 25;
  }

  return Math.round(score);
}

function scoreMoveOrdering(m: Move): number {
  let s = 0;
  if (m.captured) {
    s += 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece];
  }
  if (m.promotion) {
    s += PIECE_VALUES[m.promotion];
  }
  if (m.san.includes('+')) {
    s += 45;
  }
  return s;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  aggressive: boolean
): { score: number; pv: Move[] } {
  if (depth <= 0 || chess.isGameOver()) {
    const whiteCp = evaluateStaticWhiteCp(chess, aggressive);
    const stmScore = chess.turn() === 'w' ? whiteCp : -whiteCp;
    return { score: stmScore, pv: [] };
  }

  const legalMoves = chess.moves({ verbose: true }).sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));
  let bestScore = -99999;
  let bestPv: Move[] = [];
  let a = alpha;

  for (const move of legalMoves) {
    chess.move(move);
    const child = negamax(chess, depth - 1, -beta, -a, aggressive);
    chess.undo();

    const score = -child.score;
    if (score > bestScore) {
      bestScore = score;
      bestPv = [move, ...child.pv];
    }
    if (score > a) {
      a = score;
    }
    if (a >= beta) {
      break;
    }
  }

  return { score: bestScore, pv: bestPv };
}

export function analyzeWithLocalJsEngine(
  fen: string,
  requestedDepth: number,
  multiPv: number,
  mode: 'wukong-js' | 'human-coach'
): PvLine[] {
  const chess = new Chess(fen);
  if (chess.isGameOver()) return [];

  const aggressive = mode === 'wukong-js';
  const searchDepth = Math.min(3, Math.max(2, Math.round(requestedDepth / 5)));
  const rootTurn = chess.turn();
  const legalMoves = chess
    .moves({ verbose: true })
    .sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

  const scoredRootMoves: Array<{
    rootMove: Move;
    whiteScoreCp: number;
    mate: number | null;
    pvMoves: Move[];
  }> = [];

  for (const move of legalMoves) {
    chess.move(move);
    const child = negamax(chess, searchDepth - 1, -40000, 40000, aggressive);
    chess.undo();

    const stmScore = -child.score;
    const whiteScoreCp = rootTurn === 'w' ? stmScore : -stmScore;
    let mate: number | null = null;
    if (Math.abs(whiteScoreCp) >= 28000) {
      mate = whiteScoreCp > 0 ? 1 : -1;
    }

    scoredRootMoves.push({
      rootMove: move,
      whiteScoreCp,
      mate,
      pvMoves: [move, ...child.pv],
    });
  }

  scoredRootMoves.sort((a, b) =>
    rootTurn === 'w' ? b.whiteScoreCp - a.whiteScoreCp : a.whiteScoreCp - b.whiteScoreCp
  );

  return scoredRootMoves.slice(0, Math.max(1, multiPv)).map((entry, idx) => ({
    multipv: idx + 1,
    depth: searchDepth,
    scoreCp: entry.whiteScoreCp,
    mate: entry.mate,
    pvUci: entry.pvMoves.map((m) => `${m.from}${m.to}${m.promotion ?? ''}`),
    pvSan: entry.pvMoves.map((m) => m.san),
    from: entry.rootMove.from,
    to: entry.rootMove.to,
  }));
}
