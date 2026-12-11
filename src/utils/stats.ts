import type { AccuracyStats, QuestionEntry } from '../types/sat';

export function calcStats(entries: QuestionEntry[]): AccuracyStats {
  const total = entries.length;
  let right = 0;
  for (let i = 0; i < total; i++) {
    if (entries[i].isRight) right++;
  }
  const wrong = total - right;
  const pct = total > 0 ? Math.round((right / total) * 100) : null;
  return { total, right, wrong, pct };
}

export function formatPct(pct: number | null): string {
  return pct === null ? '—' : `${pct}%`;
}

export function getAccuracyTone(pct: number | null, total: number): 'high' | 'mid' | 'low' | 'none' {
  if (total === 0 || pct === null) return 'none';
  if (pct >= 80) return 'high';
  if (pct >= 65) return 'mid';
  return 'low';
}

export function getAccuracyTextClass(pct: number | null, total: number): string {
  const tone = getAccuracyTone(pct, total);
  switch (tone) {
    case 'high':
      return 'text-[var(--right-ink)]';
    case 'mid':
      return 'text-[var(--warn-ink)]';
    case 'low':
      return 'text-[var(--wrong-ink)]';
    default:
      return 'text-[var(--ink-muted)]';
  }
}

export function getAccuracyBarColor(pct: number | null, total: number): string {
  const tone = getAccuracyTone(pct, total);
  switch (tone) {
    case 'high':
      return 'var(--right-ink)';
    case 'mid':
      return 'var(--warn-ink)';
    case 'low':
      return 'var(--wrong-ink)';
    default:
      return 'var(--border-strong)';
  }
}

export function computeStreak(entries: QuestionEntry[]): { count: number; isRight: boolean | null } {
  let count = 0;
  let streakType: boolean | null = null;
  for (let i = entries.length - 1; i >= 0; i--) {
    const curRight = entries[i].isRight;
    if (streakType === null) {
      streakType = curRight;
      count = 1;
    } else if (curRight === streakType) {
      count++;
    } else {
      break;
    }
  }
  return { count, isRight: streakType };
}
