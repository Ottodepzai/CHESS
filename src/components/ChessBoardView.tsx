import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { useMemo, useState } from 'react';
import type { BoardTheme, MoveClassification, PvLine } from '../types/chess';
import { ClassificationBadge } from './ClassificationBadge';
import { PieceSvg } from './PieceSvg';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

function squareToSvgCenter(sq: string, flipped: boolean): { x: number; y: number } | null {
  if (sq.length !== 2) return null;
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(sq[1] as (typeof RANKS)[number]);
  if (fileIdx < 0 || rankIdx < 0) return null;

  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function buildArrowPolygon(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  shaftWidth: number,
  headWidth: number,
  headLength: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return '';

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const startOffset = 16;
  const endTipOffset = 10;
  const sx = x1 + ux * startOffset;
  const sy = y1 + uy * startOffset;
  const tx = x2 - ux * endTipOffset;
  const ty = y2 - uy * endTipOffset;

  const neckX = tx - ux * headLength;
  const neckY = ty - uy * headLength;

  const hw = shaftWidth / 2;
  const hhw = headWidth / 2;

  const pts = [
    [sx + px * hw, sy + py * hw],
    [neckX + px * hw, neckY + py * hw],
    [neckX + px * hhw, neckY + py * hhw],
    [tx, ty],
    [neckX - px * hhw, neckY - py * hhw],
    [neckX - px * hw, neckY - py * hw],
    [sx - px * hw, sy - py * hw],
  ];

  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

interface ChessBoardViewProps {
  fen: string;
  flipped: boolean;
  boardTheme: BoardTheme;
  lastMove: { from: string; to: string } | null;
  activeClassification: { square: string; classification: MoveClassification } | null;
  pvLines: PvLine[];
  arrowColors: [string, string, string, string, string];
  showArrows: boolean;
  showBadges: boolean;
  interactive: boolean;
  onUserMove: (from: string, to: string, promotion?: PieceSymbol) => boolean;
}

export function ChessBoardView({
  fen,
  flipped,
  boardTheme,
  lastMove,
  activeClassification,
  pvLines,
  arrowColors,
  showArrows,
  showBadges,
  interactive,
  onUserMove,
}: ChessBoardViewProps) {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const board = useMemo(() => chess.board(), [chess]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const stm = chess.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === stm) {
          return piece.square;
        }
      }
    }
    return null;
  }, [board, chess]);

  const legalTargets = useMemo(() => {
    const map = new Map<string, { isCapture: boolean; needsPromotion: boolean }>();
    if (!interactive || !selectedSquare) return map;
    const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
    for (const m of moves) {
      map.set(m.to, {
        isCapture: Boolean(m.captured),
        needsPromotion: Boolean(m.promotion),
      });
    }
    return map;
  }, [chess, interactive, selectedSquare]);

  const attemptMove = (from: string, to: string) => {
    const moves = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
    if (moves.length === 0) return false;
    if (moves.some((m) => m.promotion)) {
      setPendingPromotion({ from, to, color: chess.turn() });
      setSelectedSquare(null);
      return true;
    }
    const ok = onUserMove(from, to);
    setSelectedSquare(null);
    return ok;
  };

  const handleSquareClick = (sq: string) => {
    if (!interactive) return;

    if (selectedSquare && legalTargets.has(sq)) {
      attemptMove(selectedSquare, sq);
      return;
    }

    const piece = chess.get(sq as Square);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare((prev) => (prev === sq ? null : sq));
    } else {
      setSelectedSquare(null);
    }
  };

  const displayRows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const displayCols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  // Deduplicate arrows by from-to keeping highest-priority PV rank
  const renderedArrows = useMemo(() => {
    if (!showArrows || pvLines.length === 0) return [];
    const seen = new Set<string>();
    const list: Array<{ key: string; rank: number; from: string; to: string; color: string }> = [];
    for (const pv of pvLines) {
      const key = `${pv.from}-${pv.to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const color = arrowColors[(pv.multipv - 1) % arrowColors.length] ?? '#3b82f6';
      list.push({ key, rank: pv.multipv, from: pv.from, to: pv.to, color });
    }
    return list.reverse();
  }, [arrowColors, pvLines, showArrows]);

  return (
    <div id="studio-chessboard" className={`chessboard-wrapper theme-${boardTheme}`}>
      <div className="chessboard-grid">
        {displayRows.map((r, visualRowIdx) =>
          displayCols.map((c, visualColIdx) => {
            const sqName = `${FILES[c]}${RANKS[r]}`;
            const piece = board[r][c];
            const isLight = (r + c) % 2 === 0;
            const isLastMove = lastMove?.from === sqName || lastMove?.to === sqName;
            const isSelected = selectedSquare === sqName;
            const isKingCheck = checkedKingSquare === sqName;
            const targetInfo = legalTargets.get(sqName);
            const showBadgeHere =
              showBadges && activeClassification?.square === sqName
                ? activeClassification.classification
                : null;

            return (
              <div
                key={sqName}
                id={`square-${sqName}`}
                className={[
                  'board-square',
                  isLight ? 'light' : 'dark',
                  isLastMove ? 'highlighted' : '',
                  isSelected ? 'selected' : '',
                  isKingCheck ? 'in-check' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleSquareClick(sqName)}
                onDragOver={(e) => {
                  if (interactive) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  const fromSq = e.dataTransfer.getData('text/plain');
                  if (fromSq && fromSq !== sqName) {
                    attemptMove(fromSq, sqName);
                  }
                }}
              >
                {visualColIdx === 0 && <span className="coord-rank">{RANKS[r]}</span>}
                {visualRowIdx === 7 && <span className="coord-file">{FILES[c]}</span>}

                {piece && (
                  <div
                    draggable={interactive && piece.color === chess.turn()}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', sqName);
                      setSelectedSquare(sqName);
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <PieceSvg color={piece.color} type={piece.type} />
                  </div>
                )}

                {targetInfo && !piece && <span className="legal-dot" />}
                {targetInfo && piece && <span className="legal-ring" />}

                {showBadgeHere && (
                  <ClassificationBadge
                    classification={showBadgeHere}
                    size={24}
                    className="square-cls-badge"
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Multi-PV Colored Arrows SVG Overlay */}
      {renderedArrows.length > 0 && (
        <svg viewBox="0 0 800 800" className="board-overlay-svg">
          {renderedArrows.map((arrow) => {
            const p1 = squareToSvgCenter(arrow.from, flipped);
            const p2 = squareToSvgCenter(arrow.to, flipped);
            if (!p1 || !p2) return null;
            const isPrimary = arrow.rank === 1;
            const poly = buildArrowPolygon(
              p1.x,
              p1.y,
              p2.x,
              p2.y,
              isPrimary ? 19 : 14,
              isPrimary ? 42 : 33,
              isPrimary ? 34 : 28
            );
            return (
              <g key={arrow.key} opacity={isPrimary ? 0.86 : 0.62}>
                <polygon
                  points={poly}
                  fill={arrow.color}
                  stroke="rgba(12, 16, 20, 0.45)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Pawn Promotion Chooser */}
      {pendingPromotion && (
        <div
          className="promotion-backdrop"
          onClick={() => setPendingPromotion(null)}
        >
          <div className="promotion-dialog" onClick={(e) => e.stopPropagation()}>
            {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((promoPiece) => (
              <button
                key={promoPiece}
                id={`promote-${promoPiece}`}
                type="button"
                className="promotion-choice-btn"
                onClick={() => {
                  onUserMove(pendingPromotion.from, pendingPromotion.to, promoPiece);
                  setPendingPromotion(null);
                }}
              >
                <PieceSvg color={pendingPromotion.color} type={promoPiece} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
