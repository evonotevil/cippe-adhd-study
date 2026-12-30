export interface RecallRecord {
  stage: number;
  due: number | null;
  at: number;
}

export type SprintDays = 5 | 6 | 7;
export const RECALL_GROUP_SIZE = 5;
const REVIEW_LIMIT = { 5: 30, 6: 25, 7: 20 };

export type RecallProgress = {
  at: number;
  zh: boolean;
  records: Record<number, RecallRecord>;
  sprint?: { days: SprintDays; start: number };
  activity?: { day: number; fresh: number[]; reviewed: number[] };
};

export const RECALL_KEY = 'cippe-detailed-289-recall-v1';

export const INITIAL_RECALL: RecallProgress = {
  at: 1,
  zh: false,
  records: {},
};

const REVIEW_DELAYS = [0, 1, 3, 7] as const;

export function todayNumber(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
}

function isDue(record: RecallRecord | undefined, today = todayNumber()): boolean {
  return typeof record?.due === 'number' && record.due <= today;
}

export function getDueNumbers(progress: RecallProgress): number[] {
  const today = todayNumber();
  return Object.entries(progress.records)
    .filter(([, record]) => isDue(record, today))
    .sort(([leftNumber, left], [rightNumber, right]) => {
      const dueDifference = (left.due ?? 0) - (right.due ?? 0);
      return dueDifference || left.at - right.at || Number(leftNumber) - Number(rightNumber);
    })
    .map(([number]) => Number(number));
}

export function rateRecall(progress: RecallProgress, number: number, known: boolean, today = todayNumber()): RecallProgress {
  const previous = progress.records[number];
  // Count each card once per local day, even when switching between practice modes.
  const activity = progress.activity?.day === today ? progress.activity : { day: today, fresh: [], reviewed: [] };
  const bucket = previous ? 'reviewed' : 'fresh';
  const counted = activity.fresh.includes(number) || activity.reviewed.includes(number);
  const updated = {
    ...progress,
    activity: counted ? activity : { ...activity, [bucket]: [...activity[bucket], number] },
  };
  // An early look at a card should not postpone a scheduled review.
  if (known && previous && !isDue(previous, today)) return updated;
  const stage = known ? Math.min((previous?.stage ?? 0) + 1, 4) : 0;
  const due = stage === 4 ? null : today + REVIEW_DELAYS[stage];
  return {
    ...updated,
    records: {
      ...progress.records,
      [number]: { stage, due, at: Date.now() },
    },
  };
}

export interface SprintDay {
  day: number;
  date: number;
  newGoal: number;
  reviewGoal: number;
  newDone: number;
  reviewDone: number;
}

export function getDailyCounts(task: SprintDay) {
  return {
    done: task.newDone + task.reviewDone,
    // Extra reviews never replace a new card, or vice versa.
    left: Math.max(0, task.newGoal - task.newDone) + Math.max(0, task.reviewGoal - task.reviewDone),
  };
}

export function getSprintSchedule(progress: RecallProgress, total: number, today = todayNumber()): SprintDay[] {
  const { sprint, activity } = progress;
  if (!sprint) return [];
  const elapsed = Math.max(0, today - sprint.start);
  const todayActivity = activity?.day === today ? activity : undefined;
  // Reconstruct the start of today. The target stays fixed while cards are rated.
  let remaining = total - Object.keys(progress.records).length + (todayActivity?.fresh.length ?? 0);
  const schedule: SprintDay[] = [];
  for (let offset = 0; offset < sprint.days - elapsed; offset++) {
    const newGoal = Math.ceil(remaining / (sprint.days - elapsed - offset));
    const newDone = offset === 0 ? todayActivity?.fresh.length ?? 0 : 0;
    schedule.push({
      day: elapsed + offset + 1, date: today + offset,
      newGoal, newDone,
      reviewGoal: Math.min(REVIEW_LIMIT[sprint.days], total - remaining),
      reviewDone: offset === 0 ? todayActivity?.reviewed.length ?? 0 : 0,
    });
    remaining -= Math.max(newDone, newGoal);
  }
  return schedule;
}

export type SprintBatch = { type: 'new' | 'review'; numbers: number[] };

// MurmurHash3's finalizer gives each original question number a stable shuffle
// key for the local day. Removing a rated card leaves the other keys unchanged.
function dailyOrder(day: number, number: number) {
  let x = Math.imul(day, 0x9e3779b1) ^ number;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export function getSprintBatch(
  progress: RecallProgress,
  total: number,
  today = todayNumber(),
  newCardOrder?: readonly number[],
): SprintBatch | null {
  const [task] = getSprintSchedule(progress, total, today);
  if (!task) return null;
  const { records, activity } = progress;
  // When resuming a half-finished group, stop at the same five-card break.
  const batchSize = (goal: number, done: number) => Math.min(goal - done, RECALL_GROUP_SIZE - done % RECALL_GROUP_SIZE);
  if (task.reviewDone < task.reviewGoal) {
    const skip = new Set(activity?.day === today ? [...activity.fresh, ...activity.reviewed] : []);
    const candidates = Object.keys(records).map(Number).filter(n => !skip.has(n));
    // Select by priority, then shuffle the entire daily selection, not just five at a time.
    const rank = (r: RecallRecord) => r.stage === 0 ? -1 : r.due ?? Infinity;
    const shuffled = (a: number, b: number) => dailyOrder(today, a) - dailyOrder(today, b);
    candidates.sort((a, b) => rank(records[a]) - rank(records[b]) || shuffled(a, b));
    const selected = candidates.slice(0, task.reviewGoal - task.reviewDone).sort(shuffled);
    return { type: 'review', numbers: selected.slice(0, batchSize(task.reviewGoal, task.reviewDone)) };
  }
  if (task.newDone < task.newGoal) {
    const numbers = [];
    const size = batchSize(task.newGoal, task.newDone);
    // Weighted order (BoK domain priority) when supplied; seen cards are
    // skipped, so existing records and counts are never disturbed.
    const candidates = newCardOrder ?? Array.from({ length: total }, (_, i) => i + 1);
    for (const n of candidates) {
      if (numbers.length >= size) break;
      if (n >= 1 && n <= total && !records[n]) numbers.push(n);
    }
    return { type: 'new', numbers };
  }
  return null;
}
