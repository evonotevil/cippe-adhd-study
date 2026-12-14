import assert from 'node:assert/strict';
import {
  INITIAL_RECALL,
  getDailyCounts,
  getSprintBatch,
  getSprintSchedule,
  rateRecall,
  type RecallProgress,
  type SprintDays,
} from '../src/domain/recall.ts';

const TODAY = 21_000;
const TOTAL = 289;
const dayMs = 86_400_000;
const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
const record = (day: number, stage = 1, due: number | null = day) => ({
  stage,
  due,
  at: day * dayMs,
});
const plan = (days: SprintDays, records: RecallProgress['records'] = {}): RecallProgress => ({
  ...INITIAL_RECALL,
  records,
  sprint: { days, start: TODAY },
});

// A fresh plan divides all 289 questions exactly, while review load stays bounded.
const distributions = new Map<SprintDays, number[]>([
  [5, [58, 58, 58, 58, 57]],
  [6, [49, 48, 48, 48, 48, 48]],
  [7, [42, 42, 41, 41, 41, 41, 41]],
]);
for (const [days, expected] of distributions) {
  const schedule = getSprintSchedule(plan(days), TOTAL, TODAY);
  assert.deepEqual(schedule.map(item => item.newGoal), expected);
  assert.equal(schedule.reduce((sum, item) => sum + item.newGoal, 0), TOTAL);
  assert.deepEqual(
    schedule.map(item => item.reviewGoal),
    [0, ...Array(days - 1).fill(days === 5 ? 30 : days === 6 ? 25 : 20)],
  );
  let progress = plan(days);
  for (const task of schedule) {
    const count = task.reviewGoal + task.newGoal;
    let rated = 0;
    for (;;) {
      const batch = getSprintBatch(progress, TOTAL, task.date);
      if (!batch) break;
      assert.equal(batch.type, rated < task.reviewGoal ? 'review' : 'new');
      assert.ok(batch.numbers.length > 0 && batch.numbers.length <= 5);
      for (const n of batch.numbers) {
        assert.ok(++rated <= count, 'the daily queue must terminate');
        assert.equal(!!progress.records[n], batch.type === 'review');
        progress = rateRecall(progress, n, n % 9 !== 0, task.date);
      }
    }
    assert.equal(rated, count);
    assert.equal(progress.activity?.fresh.length, task.newGoal);
    assert.equal(progress.activity?.reviewed.length, task.reviewGoal);
  }
  assert.equal(Object.keys(progress.records).length, TOTAL);
}
assert.deepEqual(getSprintSchedule(INITIAL_RECALL, TOTAL, TODAY), []);
assert.deepEqual(getSprintSchedule(plan(5), TOTAL, TODAY + 5), []);
assert.equal(getSprintBatch(INITIAL_RECALL, TOTAL, TODAY), null);

// Today's target includes work already done today, so it does not move after each card.
let current = plan(7);
for (const number of range(1, 3)) current = rateRecall(current, number, true, TODAY);
let today = getSprintSchedule(current, TOTAL, TODAY)[0];
assert.deepEqual([today.newGoal, today.newDone], [42, 3]);
assert.deepEqual(getDailyCounts(today), { done: 3, left: 39 });
assert.deepEqual(getDailyCounts({ ...today, reviewGoal: 20, reviewDone: 25 }), { done: 28, left: 39 });
assert.deepEqual(getDailyCounts({ ...today, newDone: 47 }), { done: 47, left: 0 });

// A missed or an early day is absorbed by re-dividing only the remaining unseen cards.
const missed = getSprintSchedule(plan(7), TOTAL, TODAY + 1)[0];
assert.equal(missed.newGoal, 49);
const aheadRecords = Object.fromEntries(range(1, 50).map(number => [number, record(TODAY)]));
const ahead = getSprintSchedule(plan(7, aheadRecords), TOTAL, TODAY + 1)[0];
assert.equal(ahead.newGoal, 40);

// Existing cards reduce the new-card total and become today's review load.
const oldRecords = Object.fromEntries(range(1, 9).map(number => [number, record(TODAY - 1)]));
const existing = getSprintSchedule(plan(7, oldRecords), TOTAL, TODAY);
assert.equal(existing.reduce((sum, item) => sum + item.newGoal, 0), 280);
assert.deepEqual([existing[0].newGoal, existing[0].reviewGoal], [40, 9]);

// Activity is unique and mutually exclusive: a card first seen today never counts as review.
current = plan(7, { 2: record(TODAY - 1, 0, TODAY) });
current = rateRecall(current, 1, false, TODAY);
current = rateRecall(current, 1, true, TODAY);
current = rateRecall(current, 2, true, TODAY);
current = rateRecall(current, 2, false, TODAY);
assert.deepEqual(current.activity, { day: TODAY, fresh: [1], reviewed: [2] });
current = rateRecall(current, 1, true, TODAY + 1);
assert.deepEqual(current.activity, { day: TODAY + 1, fresh: [], reviewed: [1] });
const upgraded = rateRecall(INITIAL_RECALL, 1, true, TODAY);
assert.equal(upgraded.records[1].stage, 1);
assert.deepEqual(upgraded.activity, { day: TODAY, fresh: [1], reviewed: [] });

// A review group keeps its order on re-render and resumes with the unanswered suffix.
const reviewRecords = Object.fromEntries([
  ...range(1, 3).map(number => [number, record(TODAY - 1, 0, TODAY)]),
  ...range(4, 8).map(number => [number, record(TODAY - 2, 1, TODAY - 1)]),
]);
current = plan(7, reviewRecords);
const firstBatch = getSprintBatch(current, TOTAL, TODAY)!;
assert.equal(firstBatch.type, 'review');
assert.notDeepEqual(firstBatch.numbers, [1, 2, 3, 4, 5]);
assert.deepEqual(getSprintBatch({ ...current, zh: true }, TOTAL, TODAY), firstBatch);
assert.notDeepEqual(getSprintBatch(current, TOTAL, TODAY + 1), firstBatch);
for (const n of firstBatch.numbers.slice(0, 2)) current = rateRecall(current, n, false, TODAY);
assert.deepEqual(getSprintBatch(current, TOTAL, TODAY)?.numbers, firstBatch.numbers.slice(2));

// A mixed daily queue must still include every missed card ahead of optional early reviews.
const priority = plan(7, {
  ...Object.fromEntries(range(1, 50).map(n => [n, record(TODAY, 1, n > 40 ? TODAY + 2 : TODAY)])),
  51: record(TODAY, 0),
});
let resumed = priority;
const reviewed: number[] = [];
for (let i = 0; i < 4; i++) {
  const batch = getSprintBatch(resumed, TOTAL, TODAY)!;
  assert.equal(batch.type, 'review');
  reviewed.push(...batch.numbers);
  for (const n of batch.numbers) resumed = rateRecall(resumed, n, false, TODAY);
}
assert.equal(new Set(reviewed).size, 20);
assert.ok(reviewed.includes(51));
assert.ok(reviewed.every(n => n <= 40 || n === 51));
assert.deepEqual(getSprintBatch(resumed, TOTAL, TODAY), { type: 'new', numbers: range(52, 56) });

// A failed card introduced today stays in the new-card lane, then unseen numbers follow it.
current = rateRecall(plan(7), 1, false, TODAY);
assert.deepEqual(getSprintBatch(current, TOTAL, TODAY), { type: 'new', numbers: [2, 3, 4, 5] });

console.log('recall sprint tests passed');
