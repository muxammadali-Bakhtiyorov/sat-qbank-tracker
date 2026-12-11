import type { MatrixFilter, QuestionEntry, SectionDefinition } from '../types/sat';
import { calcStats, formatPct, getAccuracyBarColor, getAccuracyTextClass } from '../utils/stats';

interface MasteryMatrixProps {
  section: SectionDefinition;
  selectedSubtype: string;
  sectionAllEntries: QuestionEntry[];
  sectionSessionEntries: QuestionEntry[];
  filter: MatrixFilter;
  onChangeFilter: (filter: MatrixFilter) => void;
  onSelectSubtype: (subtype: string) => void;
}

export function MasteryMatrix({
  section,
  selectedSubtype,
  sectionAllEntries,
  sectionSessionEntries,
  filter,
  onChangeFilter,
  onSelectSubtype,
}: MasteryMatrixProps) {
  const visibleGroups = section.groups
    .map((group) => {
      const matchingSubtypes = group.subtypes.filter((sub) => {
        if (filter === 'weak') {
          const allStat = calcStats(sectionAllEntries.filter((e) => e.subtype === sub));
          return allStat.total > 0 && allStat.pct !== null && allStat.pct < 65;
        }
        if (filter === 'active') {
          const sessStat = calcStats(sectionSessionEntries.filter((e) => e.subtype === sub));
          return sessStat.total > 0;
        }
        return true;
      });
      return { group, matchingSubtypes };
    })
    .filter((item) => item.matchingSubtypes.length > 0);

  return (
    <section
      aria-label={`${section.label} domain mastery`}
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
        <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
          {section.label} mastery
        </h2>

        <div
          role="group"
          aria-label="Filter skills"
          className="inline-flex h-7 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
        >
          {(
            [
              { id: 'all', label: 'All skills' },
              { id: 'weak', label: 'Priority (<65%)' },
              { id: 'active', label: 'In session' },
            ] as const
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeFilter(item.id)}
                className={`px-2.5 text-[11.5px] font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 text-[11.5px] font-medium text-[var(--ink-muted)]">
              <th className="px-5 py-2.5 text-left font-medium">Domain &amp; skill</th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">Session</th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">All-time</th>
              <th className="w-24 px-5 py-2.5 text-right font-medium whitespace-nowrap">Mastery</th>
            </tr>
          </thead>

          <tbody>
            {visibleGroups.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center">
                  <p className="text-[13px] font-medium text-[var(--ink-secondary)]">
                    {filter === 'weak'
                      ? `No ${section.shortLabel} skills below 65% all-time accuracy`
                      : `No ${section.shortLabel} skills logged in this session yet`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeFilter('all')}
                    className="mt-2 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Show all skills
                  </button>
                </td>
              </tr>
            ) : (
              visibleGroups.flatMap(({ group, matchingSubtypes }) => {
                const gSess = calcStats(sectionSessionEntries.filter((e) => e.groupId === group.id));
                const gAll = calcStats(sectionAllEntries.filter((e) => e.groupId === group.id));

                return [
                  <tr
                    key={group.id}
                    className="border-y border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55"
                  >
                    <td className="px-5 py-2 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      {group.name}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[12px] whitespace-nowrap">
                      <span className="text-[var(--ink-secondary)]">
                        {gSess.right}/{gSess.total}
                      </span>
                      <span className={`ml-2 font-medium ${getAccuracyTextClass(gSess.pct, gSess.total)}`}>
                        {formatPct(gSess.pct)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[12px] whitespace-nowrap">
                      <span className="text-[var(--ink-secondary)]">
                        {gAll.right}/{gAll.total}
                      </span>
                      <span className={`ml-2 font-medium ${getAccuracyTextClass(gAll.pct, gAll.total)}`}>
                        {formatPct(gAll.pct)}
                      </span>
                    </td>
                    <td className="px-5 py-2">
                      <div className="ml-auto h-[3px] w-20 overflow-hidden bg-[var(--border-hairline)]">
                        <div
                          className="h-full transition-all duration-200"
                          style={{
                            width: `${gAll.pct ?? 0}%`,
                            backgroundColor: getAccuracyBarColor(gAll.pct, gAll.total),
                          }}
                        />
                      </div>
                    </td>
                  </tr>,

                  ...matchingSubtypes.map((sub) => {
                    const sSess = calcStats(sectionSessionEntries.filter((e) => e.subtype === sub));
                    const sAll = calcStats(sectionAllEntries.filter((e) => e.subtype === sub));
                    const isWeak = sAll.total > 0 && sAll.pct !== null && sAll.pct < 65;
                    const isSelected = sub === selectedSubtype;

                    return (
                      <tr
                        key={sub}
                        className={`border-b border-[var(--border-hairline)]/70 transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-soft)]'
                            : 'hover:bg-[var(--bg-subtle)]/50'
                        }`}
                      >
                        <td className="py-2 pl-8 pr-3">
                          <button
                            type="button"
                            onClick={() => onSelectSubtype(sub)}
                            className="inline-flex items-baseline gap-2 text-left text-[12.5px] text-[var(--ink-primary)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            <span className={isSelected ? 'font-semibold' : 'font-normal'}>
                              {sub}
                            </span>
                            {isWeak && (
                              <span className="text-[11px] font-medium text-[var(--warn-ink)] whitespace-nowrap">
                                · Priority
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tabular text-[12px] whitespace-nowrap">
                          <span className="text-[var(--ink-muted)]">
                            {sSess.right}/{sSess.total}
                          </span>
                          <span className={`ml-2 font-medium ${getAccuracyTextClass(sSess.pct, sSess.total)}`}>
                            {formatPct(sSess.pct)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tabular text-[12px] whitespace-nowrap">
                          <span className="text-[var(--ink-muted)]">
                            {sAll.right}/{sAll.total}
                          </span>
                          <span className={`ml-2 font-medium ${getAccuracyTextClass(sAll.pct, sAll.total)}`}>
                            {formatPct(sAll.pct)}
                          </span>
                        </td>
                        <td className="px-5 py-2">
                          <div className="ml-auto h-[3px] w-20 overflow-hidden bg-[var(--border-hairline)]">
                            <div
                              className="h-full transition-all duration-200"
                              style={{
                                width: `${sAll.pct ?? 0}%`,
                                backgroundColor: getAccuracyBarColor(sAll.pct, sAll.total),
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  }),
                ];
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
