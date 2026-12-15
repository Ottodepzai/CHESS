import { cpToWhiteWinProb } from '../engine/engineManager';
import type { ReviewedMove } from '../types/chess';
import { formatEvalLabel } from '../utils/chessFormat';

interface EvalBarProps {
  scoreCp: number;
  mate: number | null;
  flipped: boolean;
}

export function EvalBar({ scoreCp, mate, flipped }: EvalBarProps) {
  const whitePct = Math.max(4, Math.min(96, cpToWhiteWinProb(scoreCp, mate)));
  const label = formatEvalLabel(scoreCp, mate).replace(/^\+/, '');
  const whiteAhead = mate !== null ? mate > 0 : scoreCp >= 0;

  return (
    <div
      className={`eval-bar-track ${flipped ? 'flipped' : ''}`}
      title={`Đánh giá Engine: ${formatEvalLabel(scoreCp, mate)}`}
      aria-label={`Thanh đánh giá thế trận: ${formatEvalLabel(scoreCp, mate)}`}
    >
      <div className="eval-bar-fill-white" style={{ height: `${whitePct}%` }} />
      <span className="eval-bar-score top">
        {(!flipped && !whiteAhead) || (flipped && whiteAhead) ? label : ''}
      </span>
      <span className="eval-bar-score bottom">
        {(!flipped && whiteAhead) || (flipped && !whiteAhead) ? label : ''}
      </span>
    </div>
  );
}

interface EvalGraphProps {
  moves: ReviewedMove[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
}

export function EvalGraph({ moves, currentPly, onSelectPly }: EvalGraphProps) {
  if (moves.length === 0) return null;

  const width = 420;
  const height = 76;
  const points: Array<{ x: number; y: number; ply: number }> = [
    { x: 0, y: height / 2, ply: 0 },
  ];

  moves.forEach((m, idx) => {
    const whiteWin = cpToWhiteWinProb(m.evalAfterCp, m.mateAfter);
    const x = ((idx + 1) / moves.length) * width;
    const y = height - (Math.max(4, Math.min(96, whiteWin)) / 100) * height;
    points.push({ x, y, ply: m.ply });
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const activePoint = points[Math.min(points.length - 1, Math.max(0, currentPly))];

  return (
    <div className="eval-graph-box">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="eval-graph-svg"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const targetPly = Math.round(ratio * moves.length);
          onSelectPly(targetPly);
        }}
      >
        <rect x="0" y="0" width={width} height={height} fill="#1b1f23" />
        <path d={areaPath} fill="#dfd9ca" fillOpacity="0.88" />
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="#7fa650"
          strokeWidth="1"
          strokeDasharray="4 3"
          opacity="0.7"
        />
        <path d={linePath} fill="none" stroke="#7fa650" strokeWidth="1.8" />
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={0}
            x2={activePoint.x}
            y2={height}
            stroke="#eab308"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}
