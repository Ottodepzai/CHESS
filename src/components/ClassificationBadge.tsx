import type { MoveClassification } from '../types/chess';
import { CLASSIFICATION_INFO } from '../utils/chessFormat';

interface ClassificationBadgeProps {
  classification: MoveClassification;
  size?: number;
  className?: string;
}

export function ClassificationBadge({
  classification,
  size = 22,
  className,
}: ClassificationBadgeProps) {
  const info = CLASSIFICATION_INFO[classification];
  const glyph =
    classification === 'book'
      ? 'B'
      : classification === 'best'
        ? '★'
        : classification === 'excellent'
          ? '✦'
          : classification === 'good'
            ? '✓'
            : info.symbol;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className={className}
      aria-label={info.label}
    >
      <circle cx="14" cy="14" r="13" fill={info.color} stroke="#14181c" strokeWidth="1.8" />
      <text
        x="14"
        y="18.6"
        textAnchor="middle"
        fill="#101417"
        fontSize={glyph.length > 1 ? '11.5' : '13'}
        fontWeight="800"
        fontFamily="'Space Mono', monospace"
      >
        {glyph}
      </text>
    </svg>
  );
}
