import { ArrowUpRight, BookOpen, Calculator, Info } from 'lucide-react';
import { useState } from 'react';
import type { QuestionEntry, SectionId, StudySession } from '../types/sat';
import {
  estimateCompositeSatScore,
  type ModuleRoutingMode,
  type SectionScoreEstimate,
} from '../utils/satScoring';
import { formatPct, getAccuracyTextClass } from '../utils/stats';

interface ScoreEstimatorProps {
  activeSession: StudySession;
  sessionEntries: QuestionEntry[];
  allEntries: QuestionEntry[];
  onPracticeDomain: (sectionId: SectionId, groupId: string) => void;
}

type EstimateScope = 'session' | 'all';

function SectionScoreCard({
  estimate,
  onJumpToSection,
}: {
  estimate: SectionScoreEstimate;
  onJumpToSection: (sectionId: SectionId) => void;
}) {
  const Icon = estimate.sectionId === 'rw' ? BookOpen : Calculator;
  const pctPosition =
    estimate.score !== null ? Math.max(0, Math.min(100, ((estimate.score - 200) / 600) * 100)) : 0;

  return (
    <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]">
          <Icon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <span>{estimate.label}</span>
        </div>
        <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
          {estimate.confidenceLabel}
        </span>
      </div>

      {estimate.score !== null ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono-tabular text-[34px] font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
              {estimate.score}
            </span>
            <span className="font-mono-tabular text-[12.5px] text-[var(--ink-secondary)]">
              Range {estimate.low} – {estimate.high}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="relative h-1.5 w-full overflow-hidden bg-[var(--border-hairline)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${pctPosition}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[var(--ink-muted)]">
              <span>200</span>
              <span>
                {estimate.loggedCount}/{estimate.totalTestQuestions} Qs ·{' '}
                {estimate.practicedDomains}/{estimate.totalDomains} domains
              </span>
              <span>800</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-3 text-[12px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[var(--ink-secondary)]">
                IRT calibrated:{' '}
                <strong className="font-mono-tabular font-semibold text-[var(--ink-primary)]">
                  {estimate.effectiveAccuracy !== null
                    ? `${Math.round(estimate.effectiveAccuracy * 100)}%`
                    : '—'}
                </strong>
                {estimate.difficultySummary.difficultyShiftPts !== 0 && (
                  <span
                    className={`ml-1.5 font-mono-tabular text-[11.5px] font-medium ${
                      estimate.difficultySummary.difficultyShiftPts > 0
                        ? 'text-[var(--right-ink)]'
                        : 'text-[var(--warn-ink)]'
                    }`}
                  >
                    ({estimate.difficultySummary.difficultyShiftPts > 0 ? '+' : ''}
                    {estimate.difficultySummary.difficultyShiftPts} pts diff)
                  </span>
                )}
              </span>
              <span className="text-[var(--ink-muted)]">
                {estimate.routedModule === 'hard' ? 'Upper Module 2' : 'Lower Module 2 (capped)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-[var(--ink-muted)]">
              <span>
                E {estimate.difficultySummary.easyRight}/{estimate.difficultySummary.easyTotal}
                {' · '}M {estimate.difficultySummary.medRight}/{estimate.difficultySummary.medTotal}
                {' · '}H {estimate.difficultySummary.hardRight}/{estimate.difficultySummary.hardTotal}
              </span>
              {estimate.difficultySummary.untaggedTotal > 0 && (
                <span>
                  {estimate.difficultySummary.untaggedTotal} untagged
                </span>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-start justify-center gap-2 py-3">
          <span className="font-mono-tabular text-[28px] font-semibold leading-none text-[var(--ink-muted)]">
            —
          </span>
          <p className="text-[12.5px] text-[var(--ink-muted)]">
            No {estimate.label} questions logged in this scope yet.
          </p>
          <button
            type="button"
            onClick={() => onJumpToSection(estimate.sectionId)}
            className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            <span>Log {estimate.shortLabel} questions</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function DomainStructureTable({
  estimate,
  onPracticeDomain,
}: {
  estimate: SectionScoreEstimate;
  onPracticeDomain: (sectionId: SectionId, groupId: string) => void;
}) {
  const Icon = estimate.sectionId === 'rw' ? BookOpen : Calculator;
  const totalUpside = estimate.domains.reduce((sum, d) => sum + d.upsideAt90, 0);

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-[var(--ink-muted)]" />
          <div>
            <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {estimate.label} structure
            </h3>
            <p className="text-[11.5px] text-[var(--ink-muted)]">{estimate.moduleSplit}</p>
          </div>
        </div>
        {estimate.loggedCount > 0 && (
          <span className="font-mono-tabular text-[12px] text-[var(--ink-secondary)]">
            {totalUpside > 0 ? `+${totalUpside} pts upside at 90%` : 'At 90%+ target'}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 text-[11.5px] font-medium text-[var(--ink-muted)]">
              <th className="px-5 py-2.5 text-left font-medium">Official domain</th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">SAT share</th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">Accuracy</th>
              <th className="px-5 py-2.5 text-right font-medium whitespace-nowrap">
                Gain to 90%
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]/70">
            {estimate.domains.map((dom) => {
              const weightPct = Math.round(dom.weight * 100);
              return (
                <tr
                  key={dom.groupId}
                  className="transition-colors hover:bg-[var(--bg-subtle)]/55"
                >
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => onPracticeDomain(estimate.sectionId, dom.groupId)}
                      className="group text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                        <span>{dom.groupName}</span>
                        <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                      <span className="mt-0.5 block text-[11.5px] text-[var(--ink-muted)]">
                        {dom.description}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-3 text-right font-mono-tabular whitespace-nowrap">
                    <span className="font-medium text-[var(--ink-primary)]">{weightPct}%</span>
                    <span className="block text-[11px] text-[var(--ink-muted)]">
                      {dom.questionRange}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono-tabular whitespace-nowrap">
                    {dom.total > 0 ? (
                      <>
                        <span
                          className={`font-semibold ${getAccuracyTextClass(
                            dom.effectivePct,
                            dom.total,
                          )}`}
                        >
                          {formatPct(dom.rawPct)}
                        </span>
                        <span className="block text-[11px] text-[var(--ink-muted)]">
                          {dom.right}/{dom.total}
                          {dom.difficultyDeltaPct !== 0 &&
                            ` · IRT ${dom.effectivePct}%`}
                        </span>
                      </>
                    ) : (
                      <span className="text-[var(--ink-muted)]">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-mono-tabular whitespace-nowrap">
                    {dom.total === 0 ? (
                      <span className="text-[11.5px] text-[var(--ink-muted)]">Unlogged</span>
                    ) : dom.upsideAt90 > 0 ? (
                      <span className="font-semibold text-[var(--right-ink)]">
                        +{dom.upsideAt90} pts
                      </span>
                    ) : (
                      <span className="text-[11.5px] text-[var(--ink-secondary)]">On target</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ScoreEstimator({
  activeSession,
  sessionEntries,
  allEntries,
  onPracticeDomain,
}: ScoreEstimatorProps) {
  const [scope, setScope] = useState<EstimateScope>(() =>
    sessionEntries.length > 0 ? 'session' : 'all',
  );
  const [routingMode, setRoutingMode] = useState<ModuleRoutingMode>('auto');

  const activeEntries = scope === 'session' ? sessionEntries : allEntries;
  const estimate = estimateCompositeSatScore(activeEntries, routingMode);

  const compositePct =
    estimate.totalScore !== null
      ? Math.max(0, Math.min(100, ((estimate.totalScore - 400) / 1200) * 100))
      : 0;

  // Projected 1600 estimate if only one section was logged in the chosen scope
  const singleSectionProjection =
    !estimate.hasBothSections && (estimate.rw.score !== null || estimate.math.score !== null)
      ? (estimate.rw.score ?? estimate.math.score ?? 0) * 2
      : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Scope & Routing Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Probable SAT score &amp; blueprint
          </h1>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {scope === 'session'
              ? `Based on ${activeSession.name} (${sessionEntries.length} logged)`
              : `Based on all-time study history (${allEntries.length} logged)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Estimate data scope"
            className="inline-flex h-8 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              onClick={() => setScope('session')}
              className={`px-3 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'session'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
              }`}
            >
              This session ({sessionEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
              }`}
            >
              All-time ({allEntries.length})
            </button>
          </div>

          <div
            role="group"
            aria-label="Adaptive Module 2 routing assumption"
            className="inline-flex h-8 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)]"
          >
            {(
              [
                { id: 'auto', label: 'Auto M2' },
                { id: 'hard', label: 'Upper M2' },
                { id: 'standard', label: 'Lower M2' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setRoutingMode(mode.id)}
                className={`px-2.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  routingMode === mode.id
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top 3-Column Score Summary */}
      <section
        aria-label="Probable SAT score breakdown"
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
          {/* Composite 400-1600 */}
          <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                Probable total score
              </span>
              <span className="font-mono-tabular text-[11.5px] text-[var(--ink-muted)]">
                400–1600 scale
              </span>
            </div>

            {estimate.totalScore !== null ? (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono-tabular text-[40px] font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
                    {estimate.totalScore}
                  </span>
                  <span className="font-mono-tabular text-[12.5px] text-[var(--ink-secondary)]">
                    Range {estimate.totalLow} – {estimate.totalHigh}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="relative h-1.5 w-full overflow-hidden bg-[var(--border-hairline)]">
                    <div
                      className="h-full bg-[var(--ink-primary)] transition-all duration-300"
                      style={{ width: `${compositePct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                    <span>400</span>
                    <span>{estimate.totalLogged}/98 full test Qs</span>
                    <span>1600</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-[12px] text-[var(--ink-secondary)]">
                  <span>
                    R&amp;W {estimate.rw.score} + Math {estimate.math.score}
                  </span>
                  <span className="font-mono-tabular text-[var(--ink-muted)]">
                    ±{Math.round(((estimate.totalHigh ?? 0) - (estimate.totalLow ?? 0)) / 2)} pts
                  </span>
                </div>
              </>
            ) : singleSectionProjection !== null ? (
              <div className="flex flex-1 flex-col justify-between gap-3">
                <div>
                  <span className="font-mono-tabular text-[34px] font-semibold leading-none tracking-tight text-[var(--ink-secondary)]">
                    ~{singleSectionProjection}
                  </span>
                  <span className="ml-2 text-[12px] text-[var(--ink-muted)]">projected pace</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                  Only one section is logged in this scope. Log questions in the remaining section
                  for a true composite score.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center gap-2 py-3">
                <span className="font-mono-tabular text-[34px] font-semibold leading-none text-[var(--ink-muted)]">
                  —
                </span>
                <p className="text-[12.5px] text-[var(--ink-muted)]">
                  Log questions in Reading &amp; Writing and Math to compute your probable SAT
                  score.
                </p>
              </div>
            )}
          </div>

          <SectionScoreCard
            estimate={estimate.rw}
            onJumpToSection={(sec) =>
              onPracticeDomain(sec, estimate.rw.domains[0]?.groupId || 'rw-craft')
            }
          />

          <SectionScoreCard
            estimate={estimate.math}
            onJumpToSection={(sec) =>
              onPracticeDomain(sec, estimate.math.domains[0]?.groupId || 'math-algebra')
            }
          />
        </div>
      </section>

      {/* Official SAT Structure Breakdown Tables */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <DomainStructureTable estimate={estimate.rw} onPracticeDomain={onPracticeDomain} />
        <DomainStructureTable estimate={estimate.math} onPracticeDomain={onPracticeDomain} />
      </div>

      {/* Digital SAT Blueprint & Scoring Methodology */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          <div className="grid grid-cols-1 gap-4 text-[12px] leading-relaxed text-[var(--ink-secondary)] md:grid-cols-2">
            <div>
              <span className="font-semibold text-[var(--ink-primary)]">
                Adaptive Digital SAT structure
              </span>
              <p className="mt-1">
                The Digital SAT runs 98 questions across 2 hours 14 minutes: 54 Reading &amp; Writing
                questions (two 27-question modules, 64 min) and 44 Math questions (two 22-question
                modules, 70 min). Each section includes 4 unscored pretest items and routes Module 2
                difficulty based on Module 1 performance.
              </p>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-primary)]">
                How this estimator calculates your score
              </span>
              <p className="mt-1">
                Uses a 3-parameter Bayesian IRT ability model weighted by College Board domain
                shares (R&amp;W: 28/26/26/20%; Math: 35/35/15/15%). Solving tagged Hard items raises
                your estimated ability more than Easy items, while SPR grid-ins reduce guessing
                inflation compared to 4-option multiple choice.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
