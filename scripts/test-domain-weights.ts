import assert from 'node:assert/strict';
import {
  DOMAIN_PRIORITY,
  DOMAIN_WEIGHTS,
  RECOMMENDED_REVIEW_DAY_ORDER,
  STUDY_DAY_DOMAIN,
  buildWeightedNewCardOrder,
} from '../src/data/domainWeights.ts';
import { STUDY_DAYS } from '../src/data/studyPlan.ts';
import { INITIAL_RECALL, getSprintBatch, type RecallProgress } from '../src/domain/recall.ts';

const TOTAL = 289;
const TODAY = 21_000;

// Weights are the BoK v1.3.3 blueprint ranges; II and III lead.
assert.deepEqual(DOMAIN_PRIORITY, ['II', 'III', 'IV', 'V', 'I']);
assert.deepEqual(DOMAIN_WEIGHTS.II.questions, [18, 28]);
assert.deepEqual(DOMAIN_WEIGHTS.III.questions, [13, 21]);

// Every card appears exactly once: reordering cannot drop or duplicate progress keys.
const order = buildWeightedNewCardOrder(TOTAL);
assert.equal(order.length, TOTAL);
assert.equal(new Set(order).size, TOTAL);
assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: TOTAL }, (_, i) => i + 1));

// Domain II/III cards dominate the front of the queue.
const domainOf = new Map<number, string>();
for (const day of STUDY_DAYS) {
  const domain = STUDY_DAY_DOMAIN[day.day];
  if (!domain) continue;
  for (const n of [...day.sourceNumbers, ...day.extraNumbers]) {
    if (!domainOf.has(n)) domainOf.set(n, domain);
  }
}
const front = order.slice(0, 50).filter((n) => domainOf.get(n) === 'II' || domainOf.get(n) === 'III');
assert.ok(front.length >= 25, `expected II/III to lead, got ${front.length}/50`);

// Seen cards are skipped and existing records are left untouched.
const progress: RecallProgress = {
  ...INITIAL_RECALL,
  records: Object.fromEntries(order.slice(0, 9).map((n) => [n, { stage: 1, due: TODAY + 3, at: 1 }])),
  sprint: { days: 7, start: TODAY },
  // Today's review quota already met, so the next batch is new cards.
  activity: { day: TODAY, fresh: [], reviewed: order.slice(0, 9) },
};
const before = JSON.stringify(progress.records);
const batch = getSprintBatch(progress, TOTAL, TODAY, order);
assert.equal(batch?.type, 'new');
assert.ok(batch!.numbers.every((n) => !progress.records[n]));
assert.equal(JSON.stringify(progress.records), before);
assert.equal(Object.keys(progress.records).length, 9);

// Review-day order covers all 30 days once, mock days last.
assert.equal(RECOMMENDED_REVIEW_DAY_ORDER.length, 30);
assert.equal(new Set(RECOMMENDED_REVIEW_DAY_ORDER).size, 30);
assert.deepEqual(RECOMMENDED_REVIEW_DAY_ORDER.slice(-3), [28, 29, 30]);

console.log('domain weight tests passed');
