export type EngineId =
  | 'stockfish-wasm'
  | 'stockfish-asm'
  | 'wukong-js'
  | 'human-coach';

export type OpeningBookId =
  | 'grandmaster'
  | 'fischer'
  | 'tal'
  | 'karpov'
  | 'gambit';

export type BoardTheme = 'classic' | 'walnut' | 'slate' | 'tournament';

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface PvLine {
  multipv: number;
  depth: number;
  /** Score normalized from White's perspective in centipawns */
  scoreCp: number;
  /** Mate in N moves normalized from White's perspective (+N = White mates, -N = Black mates) */
  mate: number | null;
  pvUci: string[];
  pvSan: string[];
  from: string;
  to: string;
}

export interface ReviewedMove {
  ply: number;
  moveNumber: number;
  san: string;
  uci: string;
  from: string;
  to: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number;
  evalAfterCp: number;
  mateBefore: number | null;
  mateAfter: number | null;
  bestMoveUci: string;
  bestMoveSan: string;
  winProbBefore: number;
  winProbAfter: number;
  cpLoss: number;
  classification: MoveClassification;
  explanation: string;
}

export interface GameReviewSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteEstimatedElo: number;
  blackEstimatedElo: number;
  openingName: string;
  eco: string;
  counts: {
    w: Record<MoveClassification, number>;
    b: Record<MoveClassification, number>;
  };
  moves: ReviewedMove[];
}

export interface StudioConfig {
  engine: EngineId;
  depth: number;
  reviewDepth: number;
  multiPv: number;
  elo: number;
  limitStrength: boolean;
  arrowColors: [string, string, string, string, string];
  showArrows: boolean;
  showEvalBar: boolean;
  showBadges: boolean;
  soundEnabled: boolean;
  boardTheme: BoardTheme;
  bookStyle: OpeningBookId;
  defaultPlatform: 'chess.com' | 'lichess';
  defaultUsername: string;
}

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  engine: 'stockfish-wasm',
  depth: 14,
  reviewDepth: 11,
  multiPv: 3,
  elo: 2400,
  limitStrength: false,
  arrowColors: ['#3b82f6', '#7fa650', '#eab308', '#f97316', '#ef4444'],
  showArrows: true,
  showEvalBar: true,
  showBadges: true,
  soundEnabled: true,
  boardTheme: 'classic',
  bookStyle: 'grandmaster',
  defaultPlatform: 'chess.com',
  defaultUsername: 'Ottodepzaiiiiiiiiiii',
};

export interface ArchiveGameItem {
  id: string;
  platform: 'chess.com' | 'lichess';
  white: string;
  black: string;
  whiteRating?: number;
  blackRating?: number;
  result: string;
  date: string;
  timeControl: string;
  pgn: string;
}
