export interface RecallRecord {
  stage: number;
  due: number | null;
  at: number;
}

export type RecallProgress = {
  at: number;
  zh: boolean;
  records: Record<number, RecallRecord>;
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

export function rateRecall(progress: RecallProgress, number: number, known: boolean): RecallProgress {
  const previous = progress.records[number];
  // An early look at a card should not postpone a scheduled review.
  if (known && previous && !isDue(previous)) return { ...progress };
  const stage = known ? Math.min((previous?.stage ?? 0) + 1, 4) : 0;
  const due = stage === 4 ? null : todayNumber() + REVIEW_DELAYS[stage];
  return {
    ...progress,
    records: {
      ...progress.records,
      [number]: { stage, due, at: Date.now() },
    },
  };
}
