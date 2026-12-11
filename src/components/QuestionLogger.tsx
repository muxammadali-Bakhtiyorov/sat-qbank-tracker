import {
  BarChart2,
  BookOpen,
  Check,
  CheckCheck,
  Compass,
  FileText,
  PenLine,
  RotateCcw,
  Sigma,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { SUBTYPE_HOTKEYS } from '../data/satTaxonomy';
import type {
  DifficultyCode,
  DomainGroup,
  QuestionEntry,
  SectionDefinition,
} from '../types/sat';
import { calcStats, formatPct, getAccuracyTextClass } from '../utils/stats';

const DOMAIN_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'rw-craft': BookOpen,
  'rw-info': FileText,
  'rw-conventions': CheckCheck,
  'rw-expression': PenLine,
  'math-algebra': SlidersHorizontal,
  'math-advanced': Sigma,
  'math-psda': BarChart2,
  'math-geom': Compass,
};

interface QuestionLoggerProps {
  section: SectionDefinition;
  selectedGroup: DomainGroup;
  selectedSubtype: string;
  sectionAllEntries: QuestionEntry[];
  activeSessionName: string;
  canUndo: boolean;
  qbId: string;
  selectedChoice: string;
  selectedDifficulty: DifficultyCode;
  lastPulse: 'right' | 'wrong' | null;
  onSelectGroup: (groupId: string) => void;
  onSelectSubtype: (subtype: string) => void;
  onChangeQbId: (value: string) => void;
  onToggleChoice: (choice: string) => void;
  onToggleDifficulty: (difficulty: DifficultyCode) => void;
  onLogVerdict: (isRight: boolean) => void;
  onUndo: () => void;
}

export function QuestionLogger({
  section,
  selectedGroup,
  selectedSubtype,
  sectionAllEntries,
  activeSessionName,
  canUndo,
  qbId,
  selectedChoice,
  selectedDifficulty,
  lastPulse,
  onSelectGroup,
  onSelectSubtype,
  onChangeQbId,
  onToggleChoice,
  onToggleDifficulty,
  onLogVerdict,
  onUndo,
}: QuestionLoggerProps) {
  return (
    <section
      aria-label="Rapid question logger"
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:sticky lg:top-20"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
            Log {section.label}
          </h2>
        </div>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="inline-flex h-7 items-center gap-1.5 rounded border border-[var(--border-hairline)] px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Undo</span>
          <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">Z</span>
        </button>
      </div>

      <div className="flex flex-col gap-5 p-5">
        {/* Step 1: Domain Group */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">Domain</span>
            <span className="text-[11.5px] text-[var(--ink-muted)] truncate">
              {selectedGroup.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {section.groups.map((group) => {
              const gStat = calcStats(sectionAllEntries.filter((e) => e.groupId === group.id));
              const active = group.id === selectedGroup.id;
              const DomainIcon = DOMAIN_ICONS[group.id];

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onSelectGroup(group.id)}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors duration-150 cursor-pointer min-w-0 ${
                    active
                      ? 'border-[var(--ink-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {DomainIcon ? (
                      <DomainIcon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                        }`}
                      />
                    ) : (
                      <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)] shrink-0">
                        {group.key}
                      </span>
                    )}
                    <span
                      title={group.name}
                      className={`truncate text-[12.5px] ${active ? 'font-semibold' : 'font-medium'}`}
                    >
                      {group.name}
                    </span>
                  </span>
                  <span
                    className={`font-mono-tabular text-[11px] shrink-0 ${getAccuracyTextClass(
                      gStat.pct,
                      gStat.total,
                    )}`}
                  >
                    {formatPct(gStat.pct)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Skill Subtype (Single Hairline Ledger List) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">Skill</span>
            <span className="text-[11.5px] text-[var(--ink-muted)] truncate max-w-[240px]">
              {selectedSubtype}
            </span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]">
            {selectedGroup.subtypes.map((sub, idx) => {
              const sStat = calcStats(sectionAllEntries.filter((e) => e.subtype === sub));
              const active = sub === selectedSubtype;
              const hk = SUBTYPE_HOTKEYS[idx] || '';

              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => onSelectSubtype(sub)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`font-mono-tabular mt-0.5 text-[11px] shrink-0 ${
                        active ? 'font-semibold text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {hk}
                    </span>
                    <span
                      className={`text-[12.5px] leading-snug ${
                        active ? 'font-semibold text-[var(--ink-primary)]' : 'font-medium'
                      }`}
                    >
                      {sub}
                    </span>
                  </span>

                  <span className="flex items-center gap-2.5 font-mono-tabular text-[11.5px] shrink-0">
                    <span className="text-[var(--ink-muted)]">
                      {sStat.right}/{sStat.total}
                    </span>
                    <span
                      className={`min-w-[34px] text-right font-medium ${getAccuracyTextClass(
                        sStat.pct,
                        sStat.total,
                      )}`}
                    >
                      {formatPct(sStat.pct)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
          <input
            type="text"
            value={qbId}
            onChange={(e) => onChangeQbId(e.target.value)}
            maxLength={24}
            placeholder="Question ID"
            aria-label="Question Bank ID"
            className="h-8 w-28 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 font-mono-tabular text-[12px] text-[var(--ink-primary)] placeholder:font-sans placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />

          <div
            role="group"
            aria-label="Answer choice"
            className="inline-flex h-8 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
          >
            {section.choices.map((ch) => {
              const active = selectedChoice === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onToggleChoice(ch)}
                  title={ch === 'SPR' ? 'Student-Produced Response' : `Choice ${ch}`}
                  className={`px-2.5 font-mono-tabular text-[11.5px] font-medium transition-colors duration-100 cursor-pointer ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Difficulty"
            className="inline-flex h-8 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
          >
            {(['E', 'M', 'H'] as const).map((diff) => {
              const active = selectedDifficulty === diff;
              const title = diff === 'E' ? 'Easy' : diff === 'M' ? 'Medium' : 'Hard';
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onToggleDifficulty(diff)}
                  title={title}
                  className={`px-2.5 font-mono-tabular text-[11.5px] font-medium transition-colors duration-100 cursor-pointer ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {diff}
                </button>
              );
            })}
          </div>
        </div>

        {/* Outcome Buttons */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">Outcome</span>
            <span className="text-[11.5px] text-[var(--ink-muted)] truncate">
              Logging to {activeSessionName}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onLogVerdict(true)}
              className={`flex h-11 items-center justify-between rounded-md border border-[var(--right-border)] bg-[var(--right-bg)] px-4 text-[13.5px] font-semibold text-[var(--right-ink)] transition-transform duration-100 active:scale-[0.98] hover:brightness-95 cursor-pointer ${
                lastPulse === 'right' ? 'scale-[0.98]' : ''
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 stroke-[2.25]" />
                <span>Right</span>
              </span>
              <span className="font-mono-tabular text-[11px] font-normal opacity-75">J / →</span>
            </button>

            <button
              type="button"
              onClick={() => onLogVerdict(false)}
              className={`flex h-11 items-center justify-between rounded-md border border-[var(--wrong-border)] bg-[var(--wrong-bg)] px-4 text-[13.5px] font-semibold text-[var(--wrong-ink)] transition-transform duration-100 active:scale-[0.98] hover:brightness-95 cursor-pointer ${
                lastPulse === 'wrong' ? 'scale-[0.98]' : ''
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <X className="h-4 w-4 stroke-[2.25]" />
                <span>Wrong</span>
              </span>
              <span className="font-mono-tabular text-[11px] font-normal opacity-75">K / ←</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
