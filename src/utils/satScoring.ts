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
  untaggedRight: number;
  untaggedTotal: number;
  /** Approximate SAT points lost out of this domain's share of the 600-point section span */
  pointsCost: number;
  /** Approximate points gained by raising this domain to 90% mastery */
  upsideAt90: number;
}

export interface DifficultySummary {
  easyRight: number;
  easyTotal: number;
  medRight: number;
  medTotal: number;
  hardRight: number;
  hardTotal: number;
  untaggedRight: number;
  untaggedTotal: number;
  taggedCount: number;
  /** Difference in SAT points between IRT difficulty-calibrated score and flat raw-accuracy score */
  difficultyShiftPts: number;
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
  difficultySummary: DifficultySummary;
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
 * 3PL IRT item parameters mapped onto SAT logit ability theta in [-3.0, +3.0],
 * where theta = 0 corresponds to ~510 and 1 SD ≈ 115 SAT points.
 * - Easy (E): b = -0.85 (~410 difficulty)
 * - Medium (M): b = +0.20 (~535 difficulty)
 * - Hard (H): b = +1.35 (~665 difficulty)
 * - Untagged (''): b = +0.15 with lower discrimination so untagged items act neutrally
 */
function getItemParams(entry: QuestionEntry): { a: number; b: number; c: number } {
  const isSpr = entry.choice === 'SPR';
  const c = isSpr ? 0.04 : 0.2;

  switch (entry.difficulty) {
    case 'E':
      return { a: 1.15, b: -1.05, c };
    case 'M':
      return { a: 1.25, b: 0.2, c };
    case 'H':
      return { a: 1.35, b: 1.35, c };
    default:
      return { a: 0.9, b: 0.15, c };
  }
}

function irtProb(theta: number, a: number, b: number, c: number): number {
  const z = clamp(a * (theta - b), -12, 12);
  const logistic = 1 / (1 + Math.exp(-z));
  return clamp(c + (1 - c) * logistic, 1e-6, 1 - 1e-6);
}

function thetaToScore(theta: number): number {
  return clamp(510 + 120 * theta, 200, 800);
}

/**
 * Bayesian EAP (Expected A Posteriori) estimator over theta grid [-3.0, +3.0]
 * combining official College Board domain weights + 3PL item difficulty.
 */
function estimateIrtAbility(
  items: Array<{ entry: QuestionEntry; weight: number }>,
  neutralizeDifficulty = false,
): { meanTheta: number; sdTheta: number; impliedAccuracy: number } {
  const minTheta = -3.0;
  const maxTheta = 3.0;
  const step = 0.05;
  const count = Math.round((maxTheta - minTheta) / step) + 1;

  const priorMean = 0.1;
  const priorSd = 1.35;

  const logPosts = new Float64Array(count);
  let maxLog = -Infinity;

  for (let k = 0; k < count; k++) {
    const theta = minTheta + k * step;
    const priorLog = -0.5 * Math.pow((theta - priorMean) / priorSd, 2);
    let ll = priorLog;

    for (let i = 0; i < items.length; i++) {
      const { entry, weight } = items[i];
      const params = neutralizeDifficulty
        ? { a: 1.05, b: 0.15, c: entry.choice === 'SPR' ? 0.04 : 0.2 }
        : getItemParams(entry);
      const p = irtProb(theta, params.a, params.b, params.c);
      ll += weight * (entry.isRight ? Math.log(p) : Math.log(1 - p));
    }

    logPosts[k] = ll;
    if (ll > maxLog) maxLog = ll;
  }

  let weightSum = 0;
  let thetaSum = 0;
  for (let k = 0; k < count; k++) {
    const theta = minTheta + k * step;
    const w = Math.exp(logPosts[k] - maxLog);
    weightSum += w;
    thetaSum += w * theta;
  }

  const meanTheta = thetaSum / weightSum;
  let varSum = 0;
  for (let k = 0; k < count; k++) {
    const theta = minTheta + k * step;
    const w = Math.exp(logPosts[k] - maxLog);
    varSum += w * Math.pow(theta - meanTheta, 2);
  }
  const sdTheta = Math.sqrt(varSum / weightSum);

  // Equivalent expected accuracy on a balanced Digital SAT mix (30% E, 40% M, 30% H)
  const impliedAccuracy =
    0.3 * irtProb(meanTheta, 1.15, -1.05, 0.2) +
    0.4 * irtProb(meanTheta, 1.25, 0.2, 0.2) +
    0.3 * irtProb(meanTheta, 1.35, 1.35, 0.2);

  return { meanTheta, sdTheta, impliedAccuracy };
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
  let untaggedRight = 0;
  let untaggedTotal = 0;

  for (const e of domainEntries) {
    if (e.isRight) right++;
    if (e.difficulty === 'E') {
      easyTotal++;
      if (e.isRight) easyRight++;
    } else if (e.difficulty === 'M') {
      medTotal++;
      if (e.isRight) medRight++;
    } else if (e.difficulty === 'H') {
      hardTotal++;
      if (e.isRight) hardRight++;
    } else {
      untaggedTotal++;
      if (e.isRight) untaggedRight++;
    }
  }

  const wrong = total - right;
  const rawAcc = total > 0 ? right / total : null;

  let effectiveAcc: number | null = null;
  if (total > 0) {
    const weightedItems = domainEntries.map((entry) => ({ entry, weight: 1 }));
    const { impliedAccuracy } = estimateIrtAbility(weightedItems, false);
    effectiveAcc = clamp(impliedAccuracy, 0, 1);
  }

  const rawPct = rawAcc !== null ? Math.round(rawAcc * 100) : null;
  const effectivePct = effectiveAcc !== null ? Math.round(effectiveAcc * 100) : null;
  const difficultyDeltaPct =
    rawPct !== null && effectivePct !== null ? effectivePct - rawPct : 0;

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
    untaggedRight,
    untaggedTotal,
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

  const difficultySummary: DifficultySummary = {
    easyRight: domains.reduce((s, d) => s + d.easyRight, 0),
    easyTotal: domains.reduce((s, d) => s + d.easyTotal, 0),
    medRight: domains.reduce((s, d) => s + d.medRight, 0),
    medTotal: domains.reduce((s, d) => s + d.medTotal, 0),
    hardRight: domains.reduce((s, d) => s + d.hardRight, 0),
    hardTotal: domains.reduce((s, d) => s + d.hardTotal, 0),
    untaggedRight: domains.reduce((s, d) => s + d.untaggedRight, 0),
    untaggedTotal: domains.reduce((s, d) => s + d.untaggedTotal, 0),
    taggedCount: domains.reduce((s, d) => s + d.easyTotal + d.medTotal + d.hardTotal, 0),
    difficultyShiftPts: 0,
  };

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
      difficultySummary,
      domains,
    };
  }

  // Domain-balanced item weights: aligns item likelihood contributions to official SAT blueprint shares
  const domainCountById = new Map(domains.map((d) => [d.groupId, d.total]));
  const domainWeightById = new Map(domains.map((d) => [d.groupId, d.weight]));

  const weightedItems = secEntries.map((entry) => {
    const domCount = domainCountById.get(entry.groupId) || 1;
    const domWeight = (domainWeightById.get(entry.groupId) || 0.25) / practicedWeightSum;
    const rawRelWeight = (domWeight * loggedCount) / domCount;
    return {
      entry,
      weight: clamp(rawRelWeight, 0.4, 2.2),
    };
  });

  const irtResult = estimateIrtAbility(weightedItems, false);
  const flatResult = estimateIrtAbility(weightedItems, true);

  let weightedRawSum = 0;
  for (const d of practiced) {
    const normWeight = d.weight / practicedWeightSum;
    weightedRawSum += ((d.rawPct ?? 0) / 100) * normWeight;
  }

  const routedModule: 'hard' | 'standard' =
    routingMode === 'auto'
      ? loggedCount >= 8 && irtResult.meanTheta < 0.25
        ? 'standard'
        : 'hard'
      : routingMode;

  let rawScore = thetaToScore(irtResult.meanTheta);
  let flatScore = thetaToScore(flatResult.meanTheta);

  // Lower Module 2 on adaptive Digital SAT caps achievable score around ~640
  if (routedModule === 'standard') {
    rawScore = Math.min(rawScore, 640);
    flatScore = Math.min(flatScore, 640);
  }

  const score = roundTo10(rawScore);
  const flatRounded = roundTo10(flatScore);
  difficultySummary.difficultyShiftPts =
    difficultySummary.taggedCount > 0 ? score - flatRounded : 0;

  // Uncertainty margin from IRT posterior SD + unpracticed domain coverage penalty
  const coveragePenalty = (1 - practicedWeightSum) * 50;
  const rawMargin = irtResult.sdTheta * 125 + coveragePenalty;
  const margin = clamp(
    roundTo10(rawMargin),
    loggedCount >= sec.totalQuestions && practiced.length === 4 ? 10 : 20,
    90,
  );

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
    effectiveAccuracy: irtResult.impliedAccuracy,
    domainCoveragePct,
    practicedDomains: practiced.length,
    totalDomains: sec.groups.length,
    routedModule,
    score,
    low,
    high,
    margin,
    confidenceLabel,
    difficultySummary,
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
