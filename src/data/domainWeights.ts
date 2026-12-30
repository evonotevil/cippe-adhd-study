import { STUDY_DAYS } from './studyPlan';

/**
 * IAPP CIPP/E Body of Knowledge v1.3.3 (effective 2025-09-01) blueprint.
 * IAPP publishes scored-question ranges, not fixed percentages; `share`
 * is each range midpoint divided by the sum of midpoints (75), used only
 * to prioritise review effort.
 */
export type CippeDomain = 'I' | 'II' | 'III' | 'IV' | 'V';

export const DOMAIN_WEIGHTS: Record<
  CippeDomain,
  { title: string; questions: readonly [number, number]; share: number }
> = {
  I: { title: 'Introduction to European Data Protection', questions: [7, 13], share: 0.13 },
  II: { title: 'European Data Protection Law and Regulation', questions: [18, 28], share: 0.31 },
  III: { title: 'European Data Processing', questions: [13, 21], share: 0.23 },
  IV: { title: 'European Data Protection: Scope and Accountability', questions: [8, 18], share: 0.17 },
  V: { title: 'Compliance with European Data Protection Law and Regulation', questions: [8, 16], share: 0.16 },
};

/** Heaviest first: II and III together are over half the paper. */
export const DOMAIN_PRIORITY: readonly CippeDomain[] = ['II', 'III', 'IV', 'V', 'I'];

/**
 * Theme-level mapping of the 30-day plan to BoK domains. The question bank
 * has no per-question domain tag, so a day is assigned by its main theme;
 * individual extra questions may belong to a neighbouring domain. Days
 * 28-30 are mock/review days and stay unassigned (scheduled last).
 * Day numbers are never renumbered: completed-day progress is keyed by them.
 */
export const STUDY_DAY_DOMAIN: Record<number, CippeDomain> = {
  1: 'I', 2: 'I',
  3: 'II', 10: 'II', 11: 'II', 12: 'II', 13: 'II', 14: 'II', 15: 'II', 16: 'II', 19: 'II',
  5: 'III', 6: 'III', 7: 'III', 8: 'III', 9: 'III', 20: 'III', 21: 'III', 22: 'III',
  4: 'IV', 17: 'IV', 18: 'IV', 23: 'IV', 24: 'IV',
  25: 'V', 26: 'V', 27: 'V',
};

/** Review-pass order for study days: by domain weight, then day number. */
export const RECOMMENDED_REVIEW_DAY_ORDER: readonly number[] = [...STUDY_DAYS]
  .sort((a, b) => {
    const rank = (day: number) => {
      const domain = STUDY_DAY_DOMAIN[day];
      return domain ? DOMAIN_PRIORITY.indexOf(domain) : DOMAIN_PRIORITY.length;
    };
    return rank(a.day) - rank(b.day) || a.day - b.day;
  })
  .map(({ day }) => day);

/**
 * New-flashcard order: smooth weighted round-robin across domain buckets
 * (source numbers in plan order), so Domain II/III cards surface first and
 * most often without dumping one domain in a single block. Every number
 * appears exactly once; already-seen cards are skipped by the caller, so
 * existing recall records (keyed by source number) are untouched.
 */
export function buildWeightedNewCardOrder(total: number): number[] {
  const buckets = new Map<CippeDomain, number[]>(
    DOMAIN_PRIORITY.map((domain) => [domain, []]),
  );
  const seen = new Set<number>();
  for (const day of STUDY_DAYS) {
    const domain = STUDY_DAY_DOMAIN[day.day];
    if (!domain) continue;
    for (const number of [...day.sourceNumbers, ...day.extraNumbers]) {
      if (number < 1 || number > total || seen.has(number)) continue;
      seen.add(number);
      buckets.get(domain)!.push(number);
    }
  }
  const order: number[] = [];
  const credit = new Map<CippeDomain, number>(DOMAIN_PRIORITY.map((d) => [d, 0]));
  let remaining = [...buckets.values()].reduce((sum, bucket) => sum + bucket.length, 0);
  while (remaining > 0) {
    let pick: CippeDomain | null = null;
    for (const domain of DOMAIN_PRIORITY) {
      if (buckets.get(domain)!.length === 0) continue;
      credit.set(domain, credit.get(domain)! + DOMAIN_WEIGHTS[domain].share);
      if (pick === null || credit.get(domain)! > credit.get(pick)!) pick = domain;
    }
    if (pick === null) break;
    credit.set(pick, credit.get(pick)! - 1);
    order.push(buckets.get(pick)!.shift()!);
    remaining -= 1;
  }
  // Mock/review-day numbers and anything unmapped keep ascending order last.
  for (let number = 1; number <= total; number++) {
    if (!seen.has(number)) order.push(number);
  }
  return order;
}
