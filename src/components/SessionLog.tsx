import { useState } from 'react';
import { Check, Download, Gauge, Search, X } from 'lucide-react';
import type { LogFilter, QuestionEntry } from '../types/sat';

interface SessionLogProps {
  sessionEntries: QuestionEntry[];
  logFilter: LogFilter;
  onChangeLogFilter: (filter: LogFilter) => void;
  onDeleteEntry: (entryId: string) => void;
  onExportCsv: () => void;
  onCheckScore: () => void;
}

export function SessionLog({
  sessionEntries,
  logFilter,
  onChangeLogFilter,
  onDeleteEntry,
  onExportCsv,
  onCheckScore,
}: SessionLogProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = sessionEntries.filter((entry) => {
    if (logFilter === 'wrong' && entry.isRight) return false;
    if (!normalizedQuery) return true;
    return (
      entry.subtype.toLowerCase().includes(normalizedQuery) ||
      entry.groupName.toLowerCase().includes(normalizedQuery) ||
      entry.qbId.toLowerCase().includes(normalizedQuery)
    );
  });

  const reversed = [...filtered].reverse();

  return (
    <section
      aria-label="Recent session log"
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">Session log</h2>
          <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
            {filtered.length} of {sessionEntries.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sessionEntries.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID or skill"
                aria-label="Filter session log"
                className="h-7 w-40 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-7 pr-2.5 text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>
          )}

          <div
            role="group"
            aria-label="Filter log outcome"
            className="inline-flex h-7 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'wrong', label: 'Wrong only' },
              ] as const
            ).map((item) => {
              const active = logFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeLogFilter(item.id)}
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

          <button
            type="button"
            onClick={onCheckScore}
            disabled={sessionEntries.length === 0}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 text-[11.5px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Gauge className="h-3 w-3 text-[var(--accent)]" />
            <span>Check score</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={sessionEntries.length === 0}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Log Table or Empty State */}
      {reversed.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {sessionEntries.length === 0
              ? 'No questions logged in this session yet'
              : normalizedQuery
                ? 'No logged questions match that search'
                : 'No wrong answers in this session'}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ink-muted)]">
            {sessionEntries.length === 0
              ? 'Select a domain and skill on the left, then click Right or Wrong.'
              : 'Adjust your filter or search query to inspect entries.'}
          </p>
          {sessionEntries.length > 0 && (logFilter === 'wrong' || normalizedQuery) && (
            <button
              type="button"
              onClick={() => {
                onChangeLogFilter('all');
                setSearchQuery('');
              }}
              className="mt-2.5 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Show all session entries
            </button>
          )}
        </div>
      ) : (
        <div className="max-h-[340px] overflow-auto">
          <table className="w-full border-collapse text-[12.5px]">
            <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] text-[11.5px] font-medium text-[var(--ink-muted)]">
              <tr className="border-b border-[var(--border-hairline)]">
                <th className="px-5 py-2 text-left font-medium whitespace-nowrap">Section</th>
                <th className="px-3 py-2 text-left font-medium whitespace-nowrap">Q-ID</th>
                <th className="px-3 py-2 text-left font-medium">Skill &amp; domain</th>
                <th className="px-3 py-2 text-left font-medium whitespace-nowrap">Choice</th>
                <th className="px-3 py-2 text-left font-medium whitespace-nowrap">Diff</th>
                <th className="px-3 py-2 text-left font-medium whitespace-nowrap">Outcome</th>
                <th className="w-10 px-4 py-2 text-right font-medium" aria-label="Remove" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]/70">
              {reversed.map((entry) => {
                const isMath = entry.section === 'math';
                return (
                  <tr
                    key={entry.id}
                    className="group transition-colors hover:bg-[var(--bg-subtle)]/55"
                  >
                    <td className="px-5 py-2.5 font-mono-tabular text-[11.5px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                      {isMath ? 'Math' : 'R&W'}
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {entry.qbId || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="block font-medium text-[var(--ink-primary)] leading-snug">
                        {entry.subtype}
                      </span>
                      <span className="block text-[11.5px] text-[var(--ink-muted)]">
                        {entry.groupName}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {entry.choice || '—'}
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {entry.difficulty || '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {entry.isRight ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--right-ink)]">
                          <Check className="h-3.5 w-3.5 stroke-[2.25]" />
                          <span>Right</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--wrong-ink)]">
                          <X className="h-3.5 w-3.5 stroke-[2.25]" />
                          <span>Wrong</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Remove entry"
                        aria-label={`Remove ${entry.subtype} entry`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--ink-muted)] opacity-60 transition-colors hover:bg-[var(--wrong-bg)] hover:text-[var(--wrong-ink)] hover:opacity-100 group-hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
