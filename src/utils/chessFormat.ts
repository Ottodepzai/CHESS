import type { MoveClassification } from '../types/chess';

export const CLASSIFICATION_INFO: Record<
  MoveClassification,
  { label: string; symbol: string; color: string }
> = {
  brilliant: { label: 'Thiên tài (Brilliant)', symbol: '!!', color: '#21b6c7' },
  great: { label: 'Xuất sắc (Great)', symbol: '!', color: '#4d9de0' },
  best: { label: 'Tốt nhất (Best)', symbol: '★', color: '#7fa650' },
  excellent: { label: 'Rất tốt (Excellent)', symbol: '✦', color: '#8ab85c' },
  good: { label: 'Hợp lý (Good)', symbol: '✓', color: '#6ba882' },
  book: { label: 'Sách khai cuộc (Book)', symbol: '📖', color: '#c99355' },
  inaccuracy: { label: 'Chưa chính xác', symbol: '?!', color: '#edb82b' },
  mistake: { label: 'Sai lầm (Mistake)', symbol: '?', color: '#ec822b' },
  blunder: { label: 'Nghiêm trọng (Blunder)', symbol: '??', color: '#df453e' },
};

export const CLASSIFICATION_ORDER: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'blunder',
];

export function formatEvalLabel(scoreCp: number, mate: number | null): string {
  if (mate !== null) {
    return `${mate > 0 ? '+' : '-'}M${Math.abs(mate)}`;
  }
  const pawns = scoreCp / 100;
  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}
