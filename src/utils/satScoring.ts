import { SAT_SECTIONS } from '../data/satTaxonomy';
import type { QuestionEntry, SectionId } from '../types/sat';

export type ModuleRoutingMode = 'auto' | 'hard' | 'standard';

export interface DomainScoreAnalysis {
  groupId: string;
  groupName: string;
  weight: number;
  questionRange: string;
  description: string;
  total: number;
  right: number;
  wrong: number;
  rawPct: number | null;
  effectivePct: number | null;
  difficultyDeltaPct: number;
  easyRight: number;
  easyTotal: number;
  medRight: number;
  medTotal: number;
  hardRight: number;
  hardTotal: number;
  /** Approximate SAT points lost out of this domain's share of the 600-point section span */
  pointsCost: number;
  /** Approximate points gained by raising this domain to 90% accuracy */
  upsideAt90: number;
}

export interface SectionScoreEstimate {
  sectionId: SectionId;
  label: string;
  shortLabel: string;
  totalTestQuestions: number;
  moduleSplit: string;
  loggedCount: number;
  rightCount: number;
  rawAccuracy: number | null;
  weightedAccuracy: number | null;
  effectiveAccuracy: number | null;
  domainCoveragePct: number;
  practicedDomains: number;
  totalDomains: number;
  routedModule: 'hard' | 'standard';
  score: number | null;
  low: number | null;
  high: number | null;
  margin: number;
  confidenceLabel: 'No data' | 'Preliminary' | 'Moderate' | 'High confidence';
  domains: DomainScoreAnalysis[];
}

export interface CompositeSatEstimate {
  rw: SectionScoreEstimate;
  math: SectionScoreEstimate;
  totalScore: number | null;
  totalLow: number | null;
  totalHigh: number | null;
  hasBothSections: boolean;
  totalLogged: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundTo10(val: number): number {
  return Math.round(val / 10) * 10;
}

/**
 * Piece-wise calibrated Digital SAT accuracy-to-section-score curve (200-800)
 * anchored to College Board Bluebook non-linear equating behavior.
 */
function interpolateSectionScore(effectiveAcc: number, routedModule: 'hard' | 'standard'): number {
  const p = clamp(effectiveAcc, 0, 1);

  const hardCurve: Array<[number, number]> = [
    [0.0, 200],
    [0.25, 340],
    [0.4, 440],
    [0.5, 500],
    [0.6, 560],
    [0.7, 620],
    [0.8, 680],
    [0.9, 740],
    [0.96, 780],
    [1.0, 800],
  ];

  // Lower Module 2 on the adaptive Digital SAT caps maximum achievable score ~630-650
  const standardCurve: Array<[number, number]> = [
    [0.0, 200],
    [0.25, 330],
    [0.4, 420],
    [0.5, 480],
    [0.6, 530],
    [0.7, 570],
    [0.8, 600],
    [0.9, 620],
    [1.0, 640],
  ];

  const curve = routedModule === 'standard' ? standardCurve : hardCurve;

  for (let i = 0; i < curve.length - 1; i++) {
    const [x0, y0] = curve[i];
    const [x1, y1] = curve[i + 1];
    if (p >= x0 && p <= x1) {
      const t = (p - x0) / (x1 - x0);
      return roundTo10(y0 + t * (y1 - y0));
    }
  }
  return routedModule === 'standard' ? 640 : 800;
}

function computeDomainAnalysis(
  entries: QuestionEntry[],
  group: (typeof SAT_SECTIONS)['rw']['groups'][number],
): DomainScoreAnalysis {
  const domainEntries = entries.filter((e) => e.groupId === group.id);
  const total = domainEntries.length;
  let right = 0;
  let easyRight = 0;
  let easyTotal = 0;
  let medRight = 0;
  let medTotal = 0;
  let hardRight = 0;
  let hardTotal = 0;

  let diffAdjustmentSum = 0;

  for (const e of domainEntries) {
    if (e.isRight) right++;

    if (e.difficulty === 'E') {
      easyTotal++;
      if (e.isRight) {
        easyRight++;
      } else {
        // Missing an Easy question hurts equated score more
        diffAdjustmentSum -= 0.08;
      }
    } else if (e.difficulty === 'M') {
      medTotal++;
      if (e.isRight) medRight++;
    } else if (e.difficulty === 'H') {
      hardTotal++;
      if (e.isRight) {
        hardRight++;
        // Solving Hard items lifts IRT ability estimate
        diffAdjustmentSum += 0.06;
      } else {
        // Missing Hard items penalizes slightly less than Easy/Med
        diffAdjustmentSum += 0.02;
      }
    }
  }

  const wrong = total - right;
  const rawAcc = total > 0 ? right / total : null;
  const avgDiffAdj = total > 0 ? clamp(diffAdjustmentSum / total, -0.08, 0.07) : 0;
  const effectiveAcc = rawAcc !== null ? clamp(rawAcc + avgDiffAdj, 0, 1) : null;

  const rawPct = rawAcc !== null ? Math.round(rawAcc * 100) : null;
  const effectivePct = effectiveAcc !== null ? Math.round(effectiveAcc * 100) : null;
  const difficultyDeltaPct =
    rawAcc !== null && effectiveAcc !== null ? Math.round((effectiveAcc - rawAcc) * 100) : 0;

  // Out of the 600 scalable points above the 200 SAT floor:
  const maxDomainPoints = group.weight * 600;
  const pointsCost =
    effectiveAcc !== null ? Math.round(((1 - effectiveAcc) * maxDomainPoints) / 5) * 5 : 0;
  const upsideAt90 =
    effectiveAcc !== null && effectiveAcc < 0.9
      ? Math.round(((0.9 - effectiveAcc) * maxDomainPoints) / 5) * 5
      : 0;

  return {
    groupId: group.id,
    groupName: group.name,
    weight: group.weight,
    questionRange: group.questionRange,
    description: group.description,
    total,
    right,
    wrong,
    rawPct,
    effectivePct,
    difficultyDeltaPct,
    easyRight,
    easyTotal,
    medRight,
    medTotal,
    hardRight,
    hardTotal,
    pointsCost,
    upsideAt90,
  };
}

export function estimateSectionScore(
  sectionId: SectionId,
  entries: QuestionEntry[],
  routingMode: ModuleRoutingMode = 'auto',
): SectionScoreEstimate {
  const sec = SAT_SECTIONS[sectionId];
  const secEntries = entries.filter((e) => e.section === sectionId);
  const loggedCount = secEntries.length;
  const rightCount = secEntries.filter((e) => e.isRight).length;
  const rawAccuracy = loggedCount > 0 ? rightCount / loggedCount : null;

  const domains = sec.groups.map((g) => computeDomainAnalysis(secEntries, g));
  const practiced = domains.filter((d) => d.total > 0);
  const practicedWeightSum = practiced.reduce((sum, d) => sum + d.weight, 0);
  const domainCoveragePct = Math.round(practicedWeightSum * 100);

  if (loggedCount === 0 || practicedWeightSum === 0) {
    return {
      sectionId,
      label: sec.label,
      shortLabel: sec.shortLabel,
      totalTestQuestions: sec.totalQuestions,
      moduleSplit: sec.moduleSplit,
      loggedCount: 0,
      rightCount: 0,
      rawAccuracy: null,
      weightedAccuracy: null,
      effectiveAccuracy: null,
      domainCoveragePct: 0,
      practicedDomains: 0,
      totalDomains: sec.groups.length,
      routedModule: routingMode === 'standard' ? 'standard' : 'hard',
      score: null,
      low: null,
      high: null,
      margin: 0,
      confidenceLabel: 'No data',
      domains,
    };
  }

  let weightedRawSum = 0;
  let weightedEffSum = 0;
  for (const d of practiced) {
    const normWeight = d.weight / practicedWeightSum;
    weightedRawSum += ((d.rawPct ?? 0) / 100) * normWeight;
    weightedEffSum += ((d.effectivePct ?? 0) / 100) * normWeight;
  }

  const routedModule: 'hard' | 'standard' =
    routingMode === 'auto'
      ? loggedCount >= 8 && weightedEffSum < 0.56
        ? 'standard'
        : 'hard'
      : routingMode;

  const score = interpolateSectionScore(weightedEffSum, routedModule);

  // Sample-size + domain-coverage uncertainty margin
  const p = clamp(weightedEffSum, 0.05, 0.95);
  const stdErr = Math.sqrt((p * (1 - p)) / loggedCount);
  const coveragePenalty = (1 - practicedWeightSum) * 55;
  const rawMargin = stdErr * 340 + coveragePenalty;
  const margin = clamp(roundTo10(rawMargin), loggedCount >= sec.totalQuestions ? 10 : 20, 80);

  const low = clamp(score - margin, 200, 800);
  const high = clamp(score + margin, 200, routedModule === 'standard' ? 650 : 800);

  let confidenceLabel: SectionScoreEstimate['confidenceLabel'] = 'Preliminary';
  if (loggedCount >= Math.round(sec.totalQuestions * 0.65) && practiced.length >= 3) {
    confidenceLabel = 'High confidence';
  } else if (loggedCount >= 12 && practiced.length >= 2) {
    confidenceLabel = 'Moderate';
  }

  return {
    sectionId,
    label: sec.label,
    shortLabel: sec.shortLabel,
    totalTestQuestions: sec.totalQuestions,
    moduleSplit: sec.moduleSplit,
    loggedCount,
    rightCount,
    rawAccuracy,
    weightedAccuracy: weightedRawSum,
    effectiveAccuracy: weightedEffSum,
    domainCoveragePct,
    practicedDomains: practiced.length,
    totalDomains: sec.groups.length,
    routedModule,
    score,
    low,
    high,
    margin,
    confidenceLabel,
    domains,
  };
}

export function estimateCompositeSatScore(
  entries: QuestionEntry[],
  routingMode: ModuleRoutingMode = 'auto',
): CompositeSatEstimate {
  const rw = estimateSectionScore('rw', entries, routingMode);
  const math = estimateSectionScore('math', entries, routingMode);
  const hasBothSections = rw.score !== null && math.score !== null;

  let totalScore: number | null = null;
  let totalLow: number | null = null;
  let totalHigh: number | null = null;

  if (rw.score !== null && math.score !== null) {
    totalScore = rw.score + math.score;
    totalLow = (rw.low ?? rw.score) + (math.low ?? math.score);
    totalHigh = (rw.high ?? rw.score) + (math.high ?? math.score);
  }

  return {
    rw,
    math,
    totalScore,
    totalLow,
    totalHigh,
    hasBothSections,
    totalLogged: rw.loggedCount + math.loggedCount,
  };
}
