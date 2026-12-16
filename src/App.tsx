import { Chess, type PieceSymbol } from 'chess.js';
import {
  BookOpen,
  Bot,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FlipVertical2,
  FolderInput,
  PackageCheck,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChessBoardView } from './components/ChessBoardView';
import { ClassificationBadge } from './components/ClassificationBadge';
import { EvalBar, EvalGraph } from './components/EvalWidgets';
import { SettingsHubView } from './components/SettingsHubView';
import {
  BOOK_STYLE_LABELS,
  CLASSIC_GAME_PRESETS,
  detectOpening,
  getBookContinuations,
} from './data/openings';
import { ENGINE_METADATA, sharedEngineController } from './engine/engineManager';
import {
  type ArchiveGameItem,
  type BoardTheme,
  DEFAULT_STUDIO_CONFIG,
  type EngineId,
  type GameReviewSummary,
  type OpeningBookId,
  type PvLine,
  type StudioConfig,
} from './types/chess';
import { fetchPublicCompletedGames } from './utils/archiveApi';
import {
  CLASSIFICATION_INFO,
  CLASSIFICATION_ORDER,
  formatEvalLabel,
} from './utils/chessFormat';
import {
  loadSavedConfigSync,
  saveStudioConfig,
  subscribeStudioConfig,
} from './utils/configStorage';
import { playChessSound } from './utils/sound';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

type DeckTab = 'review' | 'import' | 'book' | 'bot' | 'settings';

interface GameTimeline {
  fens: string[];
  sanHistory: string[];
  movesMeta: Array<{ from: string; to: string }>;
  whiteName: string;
  blackName: string;
  whiteEloTag?: string;
  blackEloTag?: string;
}

function parsePgnToTimeline(pgnText: string): GameTimeline {
  const parser = new Chess();
  parser.loadPgn(pgnText.trim());
  const headers = parser.getHeaders();
  const initialFen = headers.FEN && headers.FEN !== '?' ? headers.FEN : START_FEN;
  const verboseMoves = parser.history({ verbose: true });

  const replay = new Chess(initialFen);
  const fens: string[] = [replay.fen()];
  const sanHistory: string[] = [];
  const movesMeta: Array<{ from: string; to: string }> = [];

  for (const mv of verboseMoves) {
    const res = replay.move({
      from: mv.from,
      to: mv.to,
      promotion: mv.promotion,
    });
    fens.push(replay.fen());
    sanHistory.push(res.san);
    movesMeta.push({ from: res.from, to: res.to });
  }

  return {
    fens,
    sanHistory,
    movesMeta,
    whiteName: headers.White && headers.White !== '?' ? headers.White : 'Trắng (White)',
    blackName: headers.Black && headers.Black !== '?' ? headers.Black : 'Đen (Black)',
    whiteEloTag: headers.WhiteElo && headers.WhiteElo !== '?' ? headers.WhiteElo : undefined,
    blackEloTag: headers.BlackElo && headers.BlackElo !== '?' ? headers.BlackElo : undefined,
  };
}

export function App() {
  const [config, setConfig] = useState<StudioConfig>(loadSavedConfigSync);
  const [showHubView, setShowHubView] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('hub') === '1';
  });
  const [activeTab, setActiveTab] = useState<DeckTab>('review');
  const [flipped, setFlipped] = useState(false);

  const [timeline, setTimeline] = useState<GameTimeline>(() =>
    parsePgnToTimeline(CLASSIC_GAME_PRESETS[0].pgn)
  );
  const [currentPly, setCurrentPly] = useState<number>(0);

  // Live Multi-PV Engine State
  const [pvLines, setPvLines] = useState<PvLine[]>([]);
  const [liveDepth, setLiveDepth] = useState<number>(0);
  const [isAnalyzingLive, setIsAnalyzingLive] = useState<boolean>(false);

  // Full Game Review State
  const [reviewSummary, setReviewSummary] = useState<GameReviewSummary | null>(null);
  const [isReviewing, setIsReviewing] = useState<boolean>(false);
  const [reviewProgress, setReviewProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const reviewAbortRef = useRef<AbortController | null>(null);

  // Import & Public Archive Fetch State
  const [pgnInput, setPgnInput] = useState<string>(CLASSIC_GAME_PRESETS[0].pgn);
  const [fenInput, setFenInput] = useState<string>('');
  const [archivePlatform, setArchivePlatform] = useState<'chess.com' | 'lichess'>(
    () => loadSavedConfigSync().defaultPlatform
  );
  const [archiveUsername, setArchiveUsername] = useState<string>(
    () => loadSavedConfigSync().defaultUsername
  );
  const [archiveGames, setArchiveGames] = useState<ArchiveGameItem[]>([]);
  const [isFetchingArchive, setIsFetchingArchive] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{ text: string; isError?: boolean } | null>(
    null
  );

  // Practice vs Bot State
  const [botMatchActive, setBotMatchActive] = useState<boolean>(false);
  const [humanSide, setHumanSide] = useState<'w' | 'b'>('w');
  const [botElo, setBotElo] = useState<number>(1600);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);

  // Config Import / Export Draft (null means mirror live config)
  const [configJsonDraft, setConfigJsonDraft] = useState<string | null>(null);
  const displayedConfigJson = configJsonDraft ?? JSON.stringify(config, null, 2);

  // Persist StudioConfig & listen to Edge Popup / Options page live changes
  useEffect(() => {
    saveStudioConfig(config);
  }, [config]);

  useEffect(() => {
    return subscribeStudioConfig((synced) => {
      setConfig(synced);
      setArchivePlatform(synced.defaultPlatform);
      setArchiveUsername(synced.defaultUsername);
    });
  }, []);

  const currentFen = timeline.fens[currentPly] ?? START_FEN;
  const currentChess = useMemo(() => new Chess(currentFen), [currentFen]);
  const lastMove = currentPly > 0 ? timeline.movesMeta[currentPly - 1] ?? null : null;

  const currentReviewedMove = useMemo(() => {
    if (!reviewSummary || currentPly === 0) return null;
    return reviewSummary.moves[currentPly - 1] ?? null;
  }, [currentPly, reviewSummary]);

  const currentOpening = useMemo(
    () => detectOpening(timeline.sanHistory.slice(0, currentPly)),
    [currentPly, timeline.sanHistory]
  );

  const bookContinuations = useMemo(
    () => getBookContinuations(timeline.sanHistory.slice(0, currentPly), config.bookStyle),
    [config.bookStyle, currentPly, timeline.sanHistory]
  );

  // Live Multi-PV analysis whenever currentFen or engine settings change (paused during batch review)
  useEffect(() => {
    if (isReviewing) return;

    const abortController = new AbortController();

    void (async () => {
      await Promise.resolve();
      if (abortController.signal.aborted) return;
      setIsAnalyzingLive(true);

      try {
        const finalLines = await sharedEngineController.analyzePosition({
          fen: currentFen,
          engine: config.engine,
          depth: config.depth,
          multiPv: config.multiPv,
          limitStrength: config.limitStrength,
          elo: config.elo,
          signal: abortController.signal,
          onUpdate: (lines, d) => {
            if (!abortController.signal.aborted) {
              setPvLines(lines);
              setLiveDepth(d);
            }
          },
        });
        if (!abortController.signal.aborted) {
          setPvLines(finalLines);
          setIsAnalyzingLive(false);
        }
      } catch {
        if (!abortController.signal.aborted) {
          setIsAnalyzingLive(false);
        }
      }
    })();

    return () => {
      abortController.abort();
    };
  }, [
    config.depth,
    config.elo,
    config.engine,
    config.limitStrength,
    config.multiPv,
    currentFen,
    isReviewing,
  ]);

  const applyMoveSound = useCallback(
    (san: string, gameOver: boolean) => {
      if (gameOver) {
        playChessSound('gameEnd', config.soundEnabled);
      } else if (san.includes('+')) {
        playChessSound('check', config.soundEnabled);
      } else if (san.includes('O-O')) {
        playChessSound('castle', config.soundEnabled);
      } else if (san.includes('x')) {
        playChessSound('capture', config.soundEnabled);
      } else {
        playChessSound('move', config.soundEnabled);
      }
    },
    [config.soundEnabled]
  );

  const goToPly = useCallback(
    (targetPly: number) => {
      const bounded = Math.max(0, Math.min(timeline.fens.length - 1, targetPly));
      if (bounded > 0 && bounded !== currentPly) {
        const san = timeline.sanHistory[bounded - 1] ?? '';
        applyMoveSound(san, false);
      }
      setCurrentPly(bounded);
    },
    [applyMoveSound, currentPly, timeline.fens.length, timeline.sanHistory]
  );

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPly(currentPly - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPly(currentPly + 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToPly(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToPly(timeline.fens.length - 1);
      } else if (e.key.toLowerCase() === 'f') {
        setFlipped((f) => !f);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPly, goToPly, timeline.fens.length]);

  const handleUserMove = useCallback(
    (from: string, to: string, promotion?: PieceSymbol): boolean => {
      if (isReviewing || isBotThinking) return false;
      if (botMatchActive && currentChess.turn() !== humanSide) return false;

      const nextChess = new Chess(currentFen);
      try {
        const mv = nextChess.move({ from, to, promotion });
        if (!mv) return false;

        setReviewSummary(null);
        setTimeline((prev) => ({
          ...prev,
          fens: [...prev.fens.slice(0, currentPly + 1), nextChess.fen()],
          sanHistory: [...prev.sanHistory.slice(0, currentPly), mv.san],
          movesMeta: [...prev.movesMeta.slice(0, currentPly), { from: mv.from, to: mv.to }],
        }));
        setCurrentPly(currentPly + 1);
        applyMoveSound(mv.san, nextChess.isGameOver());
        return true;
      } catch {
        return false;
      }
    },
    [
      applyMoveSound,
      botMatchActive,
      currentChess,
      currentFen,
      currentPly,
      humanSide,
      isBotThinking,
      isReviewing,
    ]
  );

  const handlePlaySanMove = useCallback(
    (san: string) => {
      if (isReviewing) return;
      const nextChess = new Chess(currentFen);
      try {
        const mv = nextChess.move(san);
        if (!mv) return;
        handleUserMove(mv.from, mv.to, mv.promotion);
      } catch {
        // Ignore invalid SAN
      }
    },
    [currentFen, handleUserMove, isReviewing]
  );

  // Bot automatic reply when botMatchActive and it's Bot's turn at latest ply
  useEffect(() => {
    if (!botMatchActive || isReviewing) return;
    if (currentPly !== timeline.fens.length - 1) return;

    const game = new Chess(currentFen);
    if (game.isGameOver() || game.turn() === humanSide) return;

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setIsBotThinking(true);
      const botChoice = await sharedEngineController.pickBotMove(
        currentFen,
        config.engine,
        botElo
      );
      if (cancelled || !botChoice) {
        if (!cancelled) setIsBotThinking(false);
        return;
      }

      const nextGame = new Chess(currentFen);
      try {
        const mv = nextGame.move(botChoice);
        if (mv) {
          setTimeline((prev) => ({
            ...prev,
            fens: [...prev.fens, nextGame.fen()],
            sanHistory: [...prev.sanHistory, mv.san],
            movesMeta: [...prev.movesMeta, { from: mv.from, to: mv.to }],
          }));
          setCurrentPly((p) => p + 1);
          applyMoveSound(mv.san, nextGame.isGameOver());
        }
      } finally {
        if (!cancelled) setIsBotThinking(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    applyMoveSound,
    botElo,
    botMatchActive,
    config.engine,
    currentFen,
    currentPly,
    humanSide,
    isReviewing,
    timeline.fens.length,
  ]);

  const startGameReview = async () => {
    if (timeline.sanHistory.length === 0) {
      setStatusNotice({
        text: 'Hãy đi một vài nước cờ hoặc tải PGN trước khi chạy Game Review.',
        isError: true,
      });
      return;
    }

    reviewAbortRef.current?.abort();
    const controller = new AbortController();
    reviewAbortRef.current = controller;

    setBotMatchActive(false);
    setIsReviewing(true);
    setStatusNotice(null);
    setReviewProgress({ done: 0, total: timeline.fens.length });

    try {
      const summary = await sharedEngineController.runFullGameReview({
        fens: timeline.fens,
        sanHistory: timeline.sanHistory,
        engine: config.engine,
        reviewDepth: config.reviewDepth,
        signal: controller.signal,
        onProgress: (done, total) => {
          setReviewProgress({ done, total });
        },
      });

      if (summary && !controller.signal.aborted) {
        setReviewSummary(summary);
        setActiveTab('review');
        if (currentPly === 0 && timeline.fens.length > 1) {
          setCurrentPly(1);
        }
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsReviewing(false);
      }
    }
  };

  const stopGameReview = () => {
    reviewAbortRef.current?.abort();
    setIsReviewing(false);
  };

  const loadPgnIntoBoard = (pgn: string, autoSwitchReview = true) => {
    try {
      const parsed = parsePgnToTimeline(pgn);
      reviewAbortRef.current?.abort();
      setIsReviewing(false);
      setBotMatchActive(false);
      setReviewSummary(null);
      setTimeline(parsed);
      setCurrentPly(parsed.fens.length > 1 ? 1 : 0);
      setPgnInput(pgn);
      setStatusNotice({
        text: `Đã nạp thành công ván đấu: ${parsed.whiteName} vs ${parsed.blackName} (${parsed.sanHistory.length} ply).`,
      });
      if (autoSwitchReview) setActiveTab('review');
    } catch {
      setStatusNotice({
        text: 'Định dạng PGN không hợp lệ. Vui lòng kiểm tra lại biên bản nước đi.',
        isError: true,
      });
    }
  };

  const loadCustomFen = () => {
    const trimmed = fenInput.trim();
    if (!trimmed) return;
    try {
      const test = new Chess(trimmed);
      reviewAbortRef.current?.abort();
      setIsReviewing(false);
      setBotMatchActive(false);
      setReviewSummary(null);
      setTimeline({
        fens: [test.fen()],
        sanHistory: [],
        movesMeta: [],
        whiteName: 'Thế cờ FEN (Trắng)',
        blackName: 'Thế cờ FEN (Đen)',
      });
      setCurrentPly(0);
      setStatusNotice({ text: 'Đã thiết lập thế cờ từ chuỗi FEN thành công.' });
    } catch {
      setStatusNotice({ text: 'Chuỗi FEN không hợp lệ.', isError: true });
    }
  };

  const resetEmptyBoard = () => {
    reviewAbortRef.current?.abort();
    setIsReviewing(false);
    setBotMatchActive(false);
    setReviewSummary(null);
    setTimeline({
      fens: [START_FEN],
      sanHistory: [],
      movesMeta: [],
      whiteName: 'Trắng (White)',
      blackName: 'Đen (Black)',
    });
    setCurrentPly(0);
    setStatusNotice(null);
  };

  const startNewBotMatch = (side: 'w' | 'b') => {
    reviewAbortRef.current?.abort();
    setIsReviewing(false);
    setReviewSummary(null);
    const botLabel = `${ENGINE_METADATA[config.engine].name.split(' ')[0]} (${botElo})`;
    setHumanSide(side);
    setFlipped(side === 'b');
    setTimeline({
      fens: [START_FEN],
      sanHistory: [],
      movesMeta: [],
      whiteName: side === 'w' ? 'Bạn (Người chơi)' : botLabel,
      blackName: side === 'b' ? 'Bạn (Người chơi)' : botLabel,
      whiteEloTag: side === 'w' ? undefined : String(botElo),
      blackEloTag: side === 'b' ? undefined : String(botElo),
    });
    setCurrentPly(0);
    setBotMatchActive(true);
    setStatusNotice({
      text: `Bắt đầu đấu tập với ${botLabel}. Bạn cầm quân ${side === 'w' ? 'Trắng' : 'Đen'}.`,
    });
  };

  const handleFetchArchives = async () => {
    setIsFetchingArchive(true);
    setStatusNotice(null);
    try {
      const list = await fetchPublicCompletedGames(archivePlatform, archiveUsername, 8);
      setArchiveGames(list);
      if (list.length === 0) {
        setStatusNotice({ text: 'Không tìm thấy ván đấu công khai nào gần đây.' });
      }
    } catch (err) {
      setStatusNotice({
        text: err instanceof Error ? err.message : 'Lỗi kết nối API lịch sử ván đấu.',
        isError: true,
      });
    } finally {
      setIsFetchingArchive(false);
    }
  };

  // Auto-fetch latest completed game when launched from Edge Popup (?autoload=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autoload') !== '1') return;
    const saved = loadSavedConfigSync();
    if (!saved.defaultUsername) return;

    let cancelled = false;
    void (async () => {
      try {
        const list = await fetchPublicCompletedGames(
          saved.defaultPlatform,
          saved.defaultUsername,
          5
        );
        if (cancelled || list.length === 0) return;
        setArchiveGames(list);
        const latest = list[0];
        const parsed = parsePgnToTimeline(latest.pgn);
        setTimeline(parsed);
        setCurrentPly(parsed.fens.length > 1 ? 1 : 0);
        setPgnInput(latest.pgn);
        setStatusNotice({
          text: `Đã tự động nạp ván vừa kết thúc từ ${saved.defaultPlatform}: ${parsed.whiteName} vs ${parsed.blackName}.`,
        });
      } catch {
        // Silent fallback to preset game if user has no public games yet
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Determine live or reviewed Eval Bar values
  const evalDisplay = useMemo(() => {
    if (currentReviewedMove) {
      return {
        scoreCp: currentReviewedMove.evalAfterCp,
        mate: currentReviewedMove.mateAfter,
      };
    }
    if (pvLines.length > 0) {
      return {
        scoreCp: pvLines[0].scoreCp,
        mate: pvLines[0].mate,
      };
    }
    return { scoreCp: 20, mate: null };
  }, [currentReviewedMove, pvLines]);

  const topPlayer = flipped
    ? {
        color: 'w' as const,
        name: timeline.whiteName,
        elo: timeline.whiteEloTag,
        acc: reviewSummary?.whiteAccuracy,
      }
    : {
        color: 'b' as const,
        name: timeline.blackName,
        elo: timeline.blackEloTag,
        acc: reviewSummary?.blackAccuracy,
      };

  const bottomPlayer = flipped
    ? {
        color: 'b' as const,
        name: timeline.blackName,
        elo: timeline.blackEloTag,
        acc: reviewSummary?.blackAccuracy,
      }
    : {
        color: 'w' as const,
        name: timeline.whiteName,
        elo: timeline.whiteEloTag,
        acc: reviewSummary?.whiteAccuracy,
      };

  const movePairs = useMemo(() => {
    const pairs: Array<{
      moveNumber: number;
      white?: { ply: number; san: string };
      black?: { ply: number; san: string };
    }> = [];
    for (let i = 0; i < timeline.sanHistory.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: { ply: i + 1, san: timeline.sanHistory[i] },
        black: timeline.sanHistory[i + 1]
          ? { ply: i + 2, san: timeline.sanHistory[i + 1] }
          : undefined,
      });
    }
    return pairs;
  }, [timeline.sanHistory]);

  if (showHubView) {
    return (
      <SettingsHubView
        config={config}
        onChangeConfig={(next) => setConfig(next)}
        onBackToBoard={() => setShowHubView(false)}
        initialSection="guide"
      />
    );
  }

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <Sparkles size={18} />
          </div>
          <div>
            <h1 className="brand-title">ChessHv3 Studio</h1>
            <p className="brand-subtitle">
              Phân tích Đa Engine WebAssembly &amp; Tiện ích Microsoft Edge
            </p>
          </div>
        </div>

        <div className="header-status-row">
          <div className="engine-badge" id="active-engine-indicator">
            <span className={`status-dot ${isAnalyzingLive || isReviewing ? 'busy' : ''}`} />
            <span>{ENGINE_METADATA[config.engine].name}</span>
            <span>• D{liveDepth || config.depth}</span>
          </div>

          <button
            id="header-open-hub-btn"
            type="button"
            className="icon-btn active"
            onClick={() => setShowHubView(true)}
            title="Mở Bảng Tùy Chỉnh (GUIDE / SETTINGS / LOAD / EXPORT) & Tải Edge Extension"
          >
            <PackageCheck size={15} />
            <span>Edge Extension &amp; Tùy chỉnh</span>
          </button>

          <button
            id="header-new-board-btn"
            type="button"
            className="icon-btn"
            onClick={resetEmptyBoard}
            title="Bàn cờ phân tích mới"
          >
            <RotateCcw size={15} />
            <span>Bàn cờ mới</span>
          </button>

          <button
            id="header-sound-toggle-btn"
            type="button"
            className={`icon-btn ${config.soundEnabled ? 'active' : ''}`}
            onClick={() => setConfig((c) => ({ ...c, soundEnabled: !c.soundEnabled }))}
            title="Bật/tắt âm thanh"
          >
            {config.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      <main className="studio-workspace">
        {/* LEFT STAGE: Player Strips + Eval Bar + Interactive Board + Transport */}
        <section className="board-stage" aria-label="Khu vực bàn cờ phân tích">
          <div className="player-strip">
            <div className="player-meta">
              <span
                className={`player-color-chip ${topPlayer.color === 'w' ? 'white' : 'black'}`}
              />
              <span className="player-name">{topPlayer.name}</span>
              {topPlayer.elo && <span className="player-elo-tag">{topPlayer.elo}</span>}
            </div>
            {topPlayer.acc !== undefined && (
              <span className="player-accuracy-pill">{topPlayer.acc}% chính xác</span>
            )}
          </div>

          <div className="board-frame-row">
            {config.showEvalBar && (
              <EvalBar
                scoreCp={evalDisplay.scoreCp}
                mate={evalDisplay.mate}
                flipped={flipped}
              />
            )}

            <ChessBoardView
              fen={currentFen}
              flipped={flipped}
              boardTheme={config.boardTheme}
              lastMove={lastMove}
              activeClassification={
                currentReviewedMove
                  ? {
                      square: currentReviewedMove.to,
                      classification: currentReviewedMove.classification,
                    }
                  : null
              }
              pvLines={botMatchActive && !currentChess.isGameOver() ? [] : pvLines}
              arrowColors={config.arrowColors}
              showArrows={config.showArrows}
              showBadges={config.showBadges}
              interactive={!isReviewing}
              onUserMove={handleUserMove}
            />
          </div>

          <div className="player-strip">
            <div className="player-meta">
              <span
                className={`player-color-chip ${bottomPlayer.color === 'w' ? 'white' : 'black'}`}
              />
              <span className="player-name">{bottomPlayer.name}</span>
              {bottomPlayer.elo && <span className="player-elo-tag">{bottomPlayer.elo}</span>}
            </div>
            {bottomPlayer.acc !== undefined && (
              <span className="player-accuracy-pill">{bottomPlayer.acc}% chính xác</span>
            )}
          </div>

          <div className="transport-bar">
            <div className="transport-group">
              <button
                id="nav-first-btn"
                type="button"
                className="icon-btn"
                disabled={currentPly === 0}
                onClick={() => goToPly(0)}
                title="Về đầu ván (Home)"
              >
                <ChevronFirst size={17} />
              </button>
              <button
                id="nav-prev-btn"
                type="button"
                className="icon-btn"
                disabled={currentPly === 0}
                onClick={() => goToPly(currentPly - 1)}
                title="Nước trước (←)"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                id="nav-next-btn"
                type="button"
                className="icon-btn"
                disabled={currentPly >= timeline.fens.length - 1}
                onClick={() => goToPly(currentPly + 1)}
                title="Nước tiếp (→)"
              >
                <ChevronRight size={17} />
              </button>
              <button
                id="nav-last-btn"
                type="button"
                className="icon-btn"
                disabled={currentPly >= timeline.fens.length - 1}
                onClick={() => goToPly(timeline.fens.length - 1)}
                title="Tới cuối ván (End)"
              >
                <ChevronLast size={17} />
              </button>
            </div>

            <div className="transport-group">
              <button
                id="toggle-arrows-btn"
                type="button"
                className={`icon-btn ${config.showArrows ? 'active' : ''}`}
                onClick={() => setConfig((c) => ({ ...c, showArrows: !c.showArrows }))}
                title="Ẩn/Hiện mũi tên Multi-PV"
              >
                <span>PV {config.multiPv}</span>
              </button>

              <button
                id="flip-board-btn"
                type="button"
                className="icon-btn"
                onClick={() => setFlipped((f) => !f)}
                title="Xoay bàn cờ (Phím F)"
              >
                <FlipVertical2 size={16} />
                <span>Xoay bàn</span>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT DECK: Tabs + Multi-PV Lines + Active Panel */}
        <aside className="studio-deck" aria-label="Bảng điều khiển phân tích và cấu hình">
          <nav className="deck-tabs" aria-label="Chế độ chức năng">
            <button
              id="tab-review"
              type="button"
              className={`deck-tab ${activeTab === 'review' ? 'active' : ''}`}
              onClick={() => setActiveTab('review')}
            >
              <Sparkles size={15} />
              <span>Game Review</span>
            </button>
            <button
              id="tab-import"
              type="button"
              className={`deck-tab ${activeTab === 'import' ? 'active' : ''}`}
              onClick={() => setActiveTab('import')}
            >
              <FolderInput size={15} />
              <span>Nhập PGN / API</span>
            </button>
            <button
              id="tab-book"
              type="button"
              className={`deck-tab ${activeTab === 'book' ? 'active' : ''}`}
              onClick={() => setActiveTab('book')}
            >
              <BookOpen size={15} />
              <span>Khai cuộc</span>
            </button>
            <button
              id="tab-bot"
              type="button"
              className={`deck-tab ${activeTab === 'bot' ? 'active' : ''}`}
              onClick={() => setActiveTab('bot')}
            >
              <Bot size={15} />
              <span>Đấu với Bot</span>
            </button>
            <button
              id="tab-settings"
              type="button"
              className={`deck-tab ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings2 size={15} />
              <span>Cấu hình</span>
            </button>
          </nav>

          <div className="deck-body">
            {statusNotice && (
              <div className={`notice-banner ${statusNotice.isError ? 'error' : ''}`}>
                {statusNotice.text}
              </div>
            )}

            {/* Live Multi-PV Engine Evaluation Box (hidden during active unended Bot match so player isn't spoiled) */}
            {(!botMatchActive || currentChess.isGameOver()) && (
              <div className="pv-box">
                <div className="pv-header">
                  <span>
                    <strong>{ currentOpening.eco }</strong> — {currentOpening.name}
                  </span>
                  <span className="pv-meta">
                    Multi-PV {config.multiPv} • Depth {liveDepth || config.depth}
                  </span>
                </div>

                {pvLines.length > 0 ? (
                  <div className="pv-lines-list">
                    {pvLines.map((line) => {
                      const positive =
                        line.mate !== null ? line.mate > 0 : line.scoreCp >= 0;
                      const barColor =
                        config.arrowColors[(line.multipv - 1) % config.arrowColors.length];
                      return (
                        <div
                          key={line.multipv}
                          className="pv-line-item"
                          onClick={() => {
                            if (line.pvSan[0]) handlePlaySanMove(line.pvSan[0]);
                          }}
                          title="Nhấn để đi thử nhánh gợi ý này trên bàn cờ"
                        >
                          <span
                            className="pv-color-bar"
                            style={{ backgroundColor: barColor }}
                          />
                          <span
                            className={`pv-score-chip ${positive ? 'positive' : 'negative'}`}
                          >
                            {formatEvalLabel(line.scoreCp, line.mate)}
                          </span>
                          <span className="pv-moves-text">
                            {line.pvSan.join(' ') || line.pvUci.slice(0, 5).join(' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="pv-meta">
                    {currentChess.isCheckmate()
                      ? 'Chiếu hết (Checkmate).'
                      : currentChess.isDraw()
                        ? 'Ván cờ hòa (Draw).'
                        : 'Đang tính toán nhánh tối ưu...'}
                  </div>
                )}
              </div>
            )}

            {/* TAB 1: GAME REVIEW & MOVE HISTORY */}
            {activeTab === 'review' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {!isReviewing ? (
                    <button
                      id="run-game-review-btn"
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1 }}
                      disabled={timeline.sanHistory.length === 0}
                      onClick={startGameReview}
                    >
                      <Play size={16} />
                      <span>
                        {reviewSummary
                          ? 'Chấm điểm lại Game Review'
                          : `Chấm điểm Game Review (${timeline.sanHistory.length} nước)`}
                      </span>
                    </button>
                  ) : (
                    <button
                      id="stop-game-review-btn"
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1 }}
                      onClick={stopGameReview}
                    >
                      <Square size={15} />
                      <span>Dừng phân tích</span>
                    </button>
                  )}

                  <select
                    id="review-depth-select"
                    className="select-input"
                    style={{ width: 'auto' }}
                    value={config.reviewDepth}
                    disabled={isReviewing}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, reviewDepth: Number(e.target.value) }))
                    }
                    aria-label="Độ sâu Game Review"
                  >
                    <option value={8}>Nhanh (Depth 8)</option>
                    <option value={11}>Chuẩn (Depth 11)</option>
                    <option value={14}>Sâu (Depth 14)</option>
                  </select>
                </div>

                {isReviewing && (
                  <div className="review-progress-wrap">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.79rem',
                      }}
                    >
                      <span>Đang chấm điểm từng nước đi bằng {ENGINE_METADATA[config.engine].name}...</span>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>
                        {Math.round(
                          (reviewProgress.done / Math.max(1, reviewProgress.total)) * 100
                        )}
                        %
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${(reviewProgress.done / Math.max(1, reviewProgress.total)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {currentReviewedMove && (
                  <div className="coach-insight">
                    <ClassificationBadge
                      classification={currentReviewedMove.classification}
                      size={32}
                      className="coach-cls-icon"
                    />
                    <div>
                      <div className="coach-title-row">
                        <span className="coach-move-san">
                          {currentReviewedMove.moveNumber}
                          {currentReviewedMove.color === 'w' ? '.' : '...'}{' '}
                          {currentReviewedMove.san}
                        </span>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: CLASSIFICATION_INFO[currentReviewedMove.classification].color,
                          }}
                        >
                          {CLASSIFICATION_INFO[currentReviewedMove.classification].label}
                        </span>
                      </div>
                      <p className="coach-text">{currentReviewedMove.explanation}</p>
                    </div>
                  </div>
                )}

                {reviewSummary && (
                  <div className="review-summary-panel">
                    <div className="accuracy-duel-grid">
                      <div className="acc-card white">
                        <div className="acc-value">{reviewSummary.whiteAccuracy}%</div>
                        <div className="acc-label">
                          Trắng • ~{reviewSummary.whiteEstimatedElo} ELO
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted)',
                          fontWeight: 700,
                        }}
                      >
                        ACCURACY
                      </div>
                      <div className="acc-card black">
                        <div className="acc-value">{reviewSummary.blackAccuracy}%</div>
                        <div className="acc-label">
                          Đen • ~{reviewSummary.blackEstimatedElo} ELO
                        </div>
                      </div>
                    </div>

                    <EvalGraph
                      moves={reviewSummary.moves}
                      currentPly={currentPly}
                      onSelectPly={goToPly}
                    />

                    <div className="cls-breakdown-grid">
                      {CLASSIFICATION_ORDER.map((cls) => {
                        const wCount = reviewSummary.counts.w[cls];
                        const bCount = reviewSummary.counts.b[cls];
                        if (wCount === 0 && bCount === 0 && cls !== 'brilliant' && cls !== 'best' && cls !== 'blunder') {
                          return null;
                        }
                        return (
                          <div key={cls} className="cls-row">
                            <span
                              className="cls-count"
                              style={{ color: CLASSIFICATION_INFO[cls].color }}
                            >
                              {wCount}
                            </span>
                            <span className="cls-center-label">
                              <ClassificationBadge classification={cls} size={18} />
                              <span>{CLASSIFICATION_INFO[cls].label}</span>
                            </span>
                            <span
                              className="cls-count"
                              style={{ color: CLASSIFICATION_INFO[cls].color }}
                            >
                              {bCount}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="moves-scroll-box">
                  {movePairs.length === 0 ? (
                    <div
                      style={{
                        padding: '1rem',
                        fontSize: '0.82rem',
                        color: 'var(--text-muted)',
                        textAlign: 'center',
                      }}
                    >
                      Chưa có nước đi nào. Kéo/nhấn quân cờ trên bàn để phân tích trực tiếp hoặc nạp PGN.
                    </div>
                  ) : (
                    movePairs.map((pair) => {
                      const wRev = pair.white ? reviewSummary?.moves[pair.white.ply - 1] : undefined;
                      const bRev = pair.black ? reviewSummary?.moves[pair.black.ply - 1] : undefined;

                      return (
                        <div key={pair.moveNumber} className="moves-pair-row">
                          <span className="move-num-cell">{pair.moveNumber}.</span>
                          {pair.white ? (
                            <button
                              type="button"
                              className={`move-ply-btn ${currentPly === pair.white.ply ? 'current' : ''}`}
                              onClick={() => goToPly(pair.white!.ply)}
                            >
                              <span>{pair.white.san}</span>
                              {wRev && (
                                <ClassificationBadge
                                  classification={wRev.classification}
                                  size={17}
                                />
                              )}
                            </button>
                          ) : (
                            <span />
                          )}

                          {pair.black ? (
                            <button
                              type="button"
                              className={`move-ply-btn ${currentPly === pair.black.ply ? 'current' : ''}`}
                              onClick={() => goToPly(pair.black!.ply)}
                            >
                              <span>{pair.black.san}</span>
                              {bRev && (
                                <ClassificationBadge
                                  classification={bRev.classification}
                                  size={17}
                                />
                              )}
                            </button>
                          ) : (
                            <span />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {/* TAB 2: IMPORT PGN / FEN / PUBLIC COMPLETED GAMES API */}
            {activeTab === 'import' && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="archive-username-input">
                    <span>Tải ván đấu đã kết thúc từ Chess.com / Lichess API</span>
                  </label>
                  <div className="inline-input-row">
                    <select
                      id="archive-platform-select"
                      className="select-input"
                      style={{ width: '140px', flexShrink: 0 }}
                      value={archivePlatform}
                      onChange={(e) =>
                        setArchivePlatform(e.target.value as 'chess.com' | 'lichess')
                      }
                    >
                      <option value="lichess">Lichess.org</option>
                      <option value="chess.com">Chess.com</option>
                    </select>
                    <input
                      id="archive-username-input"
                      type="text"
                      className="text-input"
                      placeholder="Nhập username (vd: Hikaru, DrNykterstein)"
                      value={archiveUsername}
                      onChange={(e) => setArchiveUsername(e.target.value)}
                    />
                    <button
                      id="fetch-archive-btn"
                      type="button"
                      className="btn-primary"
                      disabled={isFetchingArchive}
                      onClick={handleFetchArchives}
                    >
                      <span>{isFetchingArchive ? 'Đang tải...' : 'Tìm ván'}</span>
                    </button>
                  </div>
                </div>

                {archiveGames.length > 0 && (
                  <div className="archive-games-list">
                    {archiveGames.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className="list-action-row"
                        onClick={() => loadPgnIntoBoard(g.pgn)}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                            {g.white} {g.whiteRating ? `(${g.whiteRating})` : ''} vs {g.black}{' '}
                            {g.blackRating ? `(${g.blackRating})` : ''}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {g.platform} • {g.date} • KQ: {g.result}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: '0.77rem',
                            fontWeight: 700,
                            color: 'var(--accent-primary)',
                          }}
                        >
                          Phân tích →
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label" htmlFor="pgn-textarea">
                    <span>Dán biên bản PGN</span>
                  </label>
                  <textarea
                    id="pgn-textarea"
                    className="textarea-input"
                    value={pgnInput}
                    onChange={(e) => setPgnInput(e.target.value)}
                    placeholder="1. e4 e5 2. Nf3 Nc6 ..."
                  />
                  <button
                    id="load-pgn-btn"
                    type="button"
                    className="btn-primary"
                    onClick={() => loadPgnIntoBoard(pgnInput)}
                  >
                    <span>Nạp PGN vào bàn phân tích</span>
                  </button>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="fen-input">
                    <span>Thiết lập thế cờ bằng FEN</span>
                  </label>
                  <div className="inline-input-row">
                    <input
                      id="fen-input"
                      type="text"
                      className="text-input"
                      placeholder={START_FEN}
                      value={fenInput}
                      onChange={(e) => setFenInput(e.target.value)}
                    />
                    <button
                      id="load-fen-btn"
                      type="button"
                      className="btn-secondary"
                      onClick={loadCustomFen}
                    >
                      <span>Nạp FEN</span>
                    </button>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">Ván đấu kinh điển mẫu (1-Click Review)</span>
                  <div className="preset-list">
                    {CLASSIC_GAME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        id={`preset-${preset.id}`}
                        type="button"
                        className="list-action-row"
                        onClick={() => loadPgnIntoBoard(preset.pgn)}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                            {preset.title}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {preset.subtitle}
                          </div>
                        </div>
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                          Nạp
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: OPENING BOOK EXPLORER */}
            {activeTab === 'book' && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="book-style-select">
                    <span>Phong cách Sách khai cuộc (Opening Repertoire)</span>
                  </label>
                  <select
                    id="book-style-select"
                    className="select-input"
                    value={config.bookStyle}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, bookStyle: e.target.value as OpeningBookId }))
                    }
                  >
                    {(Object.keys(BOOK_STYLE_LABELS) as OpeningBookId[]).map((key) => (
                      <option key={key} value={key}>
                        {BOOK_STYLE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="notice-banner">
                  Khai cuộc hiện tại: <strong>{currentOpening.eco}</strong> —{' '}
                  {currentOpening.name}
                </div>

                <div className="field-group">
                  <span className="field-label">
                    Nước đi lý thuyết tiếp theo ({bookContinuations.length})
                  </span>
                  {bookContinuations.length === 0 ? (
                    <div className="notice-banner">
                      Đã ra ngoài phạm vi sách khai cuộc tiêu chuẩn ở thế cờ này. Hãy dựa vào
                      mũi tên Multi-PV của Engine để chọn hướng phát triển quân!
                    </div>
                  ) : (
                    <div className="book-moves-list">
                      {bookContinuations.map((bm) => (
                        <button
                          key={bm.san}
                          type="button"
                          className="list-action-row"
                          onClick={() => handlePlaySanMove(bm.san)}
                        >
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                fontWeight: 700,
                                fontFamily: 'var(--font-mono)',
                              }}
                            >
                              <span>{bm.san}</span>
                              <span
                                style={{
                                  fontSize: '0.74rem',
                                  color: 'var(--text-muted)',
                                  fontFamily: 'var(--font-sans)',
                                  fontWeight: 500,
                                }}
                              >
                                {bm.eco} • {bm.openingName}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: '0.74rem',
                                color: 'var(--text-muted)',
                                marginTop: '0.2rem',
                              }}
                            >
                              Trắng thắng {bm.whiteWinPct}% • Hòa {bm.drawPct}% • Đen thắng{' '}
                              {bm.blackWinPct}%
                            </div>
                          </div>
                          {bm.preferred && (
                            <span
                              style={{
                                fontSize: '0.73rem',
                                padding: '0.16rem 0.45rem',
                                borderRadius: '4px',
                                background: 'var(--accent-primary-soft)',
                                color: 'hsl(88, 52%, 72%)',
                                fontWeight: 700,
                              }}
                            >
                              Khuyên dùng
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 4: PRACTICE VS BOT */}
            {activeTab === 'bot' && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="bot-elo-range">
                    <span>Sức mạnh Bot đối luyện</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{botElo} ELO</span>
                  </label>
                  <input
                    id="bot-elo-range"
                    type="range"
                    min={700}
                    max={3000}
                    step={50}
                    className="range-slider"
                    value={botElo}
                    onChange={(e) => setBotElo(Number(e.target.value))}
                  />
                </div>

                <div className="field-group">
                  <span className="field-label">
                    Engine đối thủ: {ENGINE_METADATA[config.engine].name}
                  </span>
                  <div style={{ display: 'flex', gap: '0.6rem' }}>
                    <button
                      id="start-bot-white-btn"
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => startNewBotMatch('w')}
                    >
                      <span>Cầm quân Trắng</span>
                    </button>
                    <button
                      id="start-bot-black-btn"
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => startNewBotMatch('b')}
                    >
                      <span>Cầm quân Đen</span>
                    </button>
                  </div>
                </div>

                {botMatchActive && (
                  <div className="notice-banner">
                    {currentChess.isGameOver() ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        <strong>
                          Ván đấu kết thúc!{' '}
                          {currentChess.isCheckmate()
                            ? 'Chiếu hết!'
                            : 'Kết quả Hòa!'}
                        </strong>
                        <button
                          id="review-bot-match-btn"
                          type="button"
                          className="btn-primary"
                          onClick={startGameReview}
                        >
                          <Sparkles size={15} />
                          <span>Chấm điểm Game Review ván đấu này</span>
                        </button>
                      </div>
                    ) : isBotThinking ? (
                      <span>Bot đang suy nghĩ nước đi...</span>
                    ) : (
                      <span>
                        Đang trong chế độ đấu tập (ẩn mũi tên gợi ý để rèn tư duy thực chiến). Sau
                        khi kết thúc ván, bạn có thể chạy Game Review ngay!
                      </span>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 5: ENGINE & VISUAL SETTINGS + CONFIG IMPORT/EXPORT */}
            {activeTab === 'settings' && (
              <>
                <div className="field-group">
                  <label className="field-label" htmlFor="engine-select">
                    <span>Bộ máy phân tích (Chess Engine)</span>
                  </label>
                  <select
                    id="engine-select"
                    className="select-input"
                    value={config.engine}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, engine: e.target.value as EngineId }))
                    }
                  >
                    {(Object.keys(ENGINE_METADATA) as EngineId[]).map((id) => (
                      <option key={id} value={id}>
                        {ENGINE_METADATA[id].name} — {ENGINE_METADATA[id].badge}
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {ENGINE_METADATA[config.engine].description}
                  </span>
                </div>

                <div className="settings-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="depth-range">
                      <span>Độ sâu phân tích (Depth)</span>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{config.depth}</span>
                    </label>
                    <input
                      id="depth-range"
                      type="range"
                      min={6}
                      max={20}
                      className="range-slider"
                      value={config.depth}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, depth: Number(e.target.value) }))
                      }
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="multipv-range">
                      <span>Số mũi tên nhánh (Multi-PV)</span>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{config.multiPv}</span>
                    </label>
                    <input
                      id="multipv-range"
                      type="range"
                      min={1}
                      max={5}
                      className="range-slider"
                      value={config.multiPv}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, multiPv: Number(e.target.value) }))
                      }
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="board-theme-select">
                    <span>Giao diện màu bàn cờ</span>
                  </label>
                  <select
                    id="board-theme-select"
                    className="select-input"
                    value={config.boardTheme}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, boardTheme: e.target.value as BoardTheme }))
                    }
                  >
                    <option value="classic">Classic Tournament Green</option>
                    <option value="walnut">Grandmaster Walnut Wood</option>
                    <option value="slate">Nordic Slate</option>
                    <option value="tournament">FIDE Forest &amp; Ivory</option>
                  </select>
                </div>

                <div className="field-group">
                  <span className="field-label">Màu sắc 5 mũi tên Multi-PV</span>
                  <div className="color-swatches-row">
                    {config.arrowColors.map((hex, idx) => (
                      <label key={idx} className="arrow-color-picker">
                        <span>PV{idx + 1}</span>
                        <input
                          type="color"
                          value={hex}
                          onChange={(e) => {
                            const updated = [...config.arrowColors] as [
                              string,
                              string,
                              string,
                              string,
                              string,
                            ];
                            updated[idx] = e.target.value;
                            setConfig((c) => ({ ...c, arrowColors: updated }));
                          }}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="settings-grid">
                  <label className="toggle-row">
                    <span>Thanh Evaluation Bar</span>
                    <input
                      type="checkbox"
                      checked={config.showEvalBar}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, showEvalBar: e.target.checked }))
                      }
                    />
                  </label>
                  <label className="toggle-row">
                    <span>Huy hiệu phân loại nước đi</span>
                    <input
                      type="checkbox"
                      checked={config.showBadges}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, showBadges: e.target.checked }))
                      }
                    />
                  </label>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="config-json-textarea">
                    <span>Nhập / Xuất cấu hình JSON (Load &amp; Export Config)</span>
                  </label>
                  <textarea
                    id="config-json-textarea"
                    className="textarea-input"
                    value={displayedConfigJson}
                    onChange={(e) => setConfigJsonDraft(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      id="apply-config-json-btn"
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        try {
                          const parsed = JSON.parse(displayedConfigJson) as Partial<StudioConfig>;
                          setConfig((prev) => ({ ...prev, ...parsed }));
                          setConfigJsonDraft(null);
                          setStatusNotice({ text: 'Đã nạp cấu hình JSON thành công!' });
                        } catch {
                          setStatusNotice({
                            text: 'JSON cấu hình không hợp lệ.',
                            isError: true,
                          });
                        }
                      }}
                    >
                      <Download size={15} />
                      <span>Load Config</span>
                    </button>

                    <button
                      id="copy-config-json-btn"
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        void navigator.clipboard?.writeText(JSON.stringify(config, null, 2));
                        setStatusNotice({ text: 'Đã sao chép JSON cấu hình vào Clipboard.' });
                      }}
                    >
                      <Copy size={15} />
                      <span>Copy JSON</span>
                    </button>

                    <button
                      id="reset-config-btn"
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setConfig(DEFAULT_STUDIO_CONFIG);
                        setConfigJsonDraft(null);
                        setStatusNotice({ text: 'Đã khôi phục cấu hình mặc định.' });
                      }}
                    >
                      <RotateCcw size={15} />
                      <span>Reset mặc định</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

export default App;
