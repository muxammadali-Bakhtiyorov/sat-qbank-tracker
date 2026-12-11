import type { QuestionEntry, SectionDefinition } from '../types/sat';
import { calcStats, computeStreak, formatPct, getAccuracyTextClass } from '../utils/stats';

interface MetricsStripProps {
  section: SectionDefinition;
  sectionAllEntries: QuestionEntry[];
  sectionSessionEntries: QuestionEntry[];
  totalSessionCount: number;
  totalAllCount: number;
}

export function MetricsStrip({
  section,
  sectionAllEntries,
  sectionSessionEntries,
  totalSessionCount,
  totalAllCount,
}: MetricsStripProps) {
  const sessStat = calcStats(sectionSessionEntries);
  const allStat = calcStats(sectionAllEntries);

  const allSubtypes = section.groups.flatMap((g) => g.subtypes);
  let weakest: { name: string; pct: number; right: number; total: number; wrong: number } | null = null;

  for (const sub of allSubtypes) {
    const st = calcStats(sectionAllEntries.filter((e) => e.subtype === sub));
    if (st.total > 0 && st.pct !== null) {
      if (
        !weakest ||
        st.pct < weakest.pct ||
        (st.pct === weakest.pct && st.wrong > weakest.wrong)
      ) {
        weakest = { name: sub, pct: st.pct, right: st.right, total: st.total, wrong: st.wrong };
      }
    }
  }

  const streak = computeStreak(sectionSessionEntries);
  const streakLabel =
    streak.count > 0 ? `${streak.count} ${streak.isRight ? 'Right' : 'Wrong'}` : '—';
  const streakColorClass =
    streak.count === 0
      ? 'text-[var(--ink-muted)]'
      : streak.isRight
        ? 'text-[var(--right-ink)]'
        : 'text-[var(--wrong-ink)]';

  return (
    <section
      aria-label={`${section.label} performance summary`}
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        {/* Metric 1: Session Accuracy */}
        <div className="flex flex-col justify-between gap-1.5 px-5 py-4">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
            {section.shortLabel} session accuracy
          </span>
          <div className="flex items-baseline justify-between gap-3">
            <span
              className={`font-mono-tabular text-[26px] font-semibold leading-none tracking-tight ${getAccuracyTextClass(
                sessStat.pct,
                sessStat.total,
              )}`}
            >
              {formatPct(sessStat.pct)}
            </span>
            <span className="font-mono-tabular text-[12px] text-[var(--ink-secondary)]">
              {sessStat.right}/{sessStat.total}
            </span>
          </div>
          <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
            {sessStat.right} right · {sessStat.wrong} wrong
          </span>
        </div>

        {/* Metric 2: All-Time Accuracy */}
        <div className="flex flex-col justify-between gap-1.5 px-5 py-4">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
            {section.shortLabel} all-time accuracy
          </span>
          <div className="flex items-baseline justify-between gap-3">
            <span
              className={`font-mono-tabular text-[26px] font-semibold leading-none tracking-tight ${getAccuracyTextClass(
                allStat.pct,
                allStat.total,
              )}`}
            >
              {formatPct(allStat.pct)}
            </span>
            <span className="font-mono-tabular text-[12px] text-[var(--ink-secondary)]">
              {allStat.right}/{allStat.total}
            </span>
          </div>
          <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
            {allStat.right} right · {allStat.wrong} wrong
          </span>
        </div>

        {/* Metric 3: Weakest Skill */}
        <div className="flex flex-col justify-between gap-1.5 px-5 py-4 min-w-0">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
            Priority drill target
          </span>
          <div className="flex items-baseline justify-between gap-3 min-w-0">
            <span
              title={weakest?.name || 'No logged questions yet'}
              className="truncate text-[15px] font-semibold text-[var(--ink-primary)]"
            >
              {weakest ? weakest.name : '—'}
            </span>
            {weakest && (
              <span
                className={`font-mono-tabular text-[12px] font-medium shrink-0 ${getAccuracyTextClass(
                  weakest.pct,
                  weakest.total,
                )}`}
              >
                {weakest.pct}%
              </span>
            )}
          </div>
          <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)] truncate">
            {weakest
              ? `${weakest.right}/${weakest.total} correct · ${
                  weakest.pct < 65 ? 'Below 65% threshold' : 'Lowest accuracy skill'
                }`
              : 'Log questions to surface weak skills'}
          </span>
        </div>

        {/* Metric 4: Streak & Volume */}
        <div className="flex flex-col justify-between gap-1.5 px-5 py-4">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
            Session streak &amp; volume
          </span>
          <div className="flex items-baseline justify-between gap-3">
            <span className={`font-mono-tabular text-[22px] font-semibold leading-none ${streakColorClass}`}>
              {streakLabel}
            </span>
            <span className="font-mono-tabular text-[12px] text-[var(--ink-secondary)]">
              {sessStat.total} {section.shortLabel} / {totalSessionCount} SAT
            </span>
          </div>
          <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
            {totalAllCount} total questions logged
          </span>
        </div>
      </div>
    </section>
  );
}
