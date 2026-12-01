import type { Question, QuestionLearningState, PracticeSession } from '../types';
import { shuffleArray } from '../utils/helpers';
import { createPracticeSession, getPendingMistakeIds } from './practice';

export const PLAN_VERSION = 'guided-289-v1';
export const PLAN_COMPLETION_KEY = 'cippe-study-plan-' + PLAN_VERSION;
export const MOCK_REVIEW_KEY = PLAN_COMPLETION_KEY + '-mock-review';

interface CourseDay {
  day: number;
  sourceNumbers: readonly number[];
  extraNumbers: readonly number[];
}

export function reviewCandidates(session: PracticeSession | null): number[] {
  if (!session) return [];
  return [...new Set([
    ...session.attempts.filter(a => !a.isCorrect).map(a => a.questionId),
    ...session.items.filter(item => item.flagged || (session.mode === 'exam' && !item.selectedAnswer)).map(item => item.questionId),
  ])];
}

export function createCoursePractice(
  bank: Question[],
  states: Record<number, QuestionLearningState>,
  day: CourseDay,
  course: readonly CourseDay[],
  extra: boolean,
  mockReview: number[],
  lastResult: PracticeSession | null,
): PracticeSession {
  const bySource = new Map(bank.map(q => [q.sourceNumber, q.id]));
  const idsFor = (numbers: readonly number[]) => numbers.flatMap(n => {
    const id = bySource.get(n);
    return id === undefined ? [] : [id];
  });
  const exam = !extra && day.day === 28;
  let ids: number[];
  if (exam) {
    const extension = new Set(course.flatMap(lesson => [...lesson.extraNumbers]));
    const available = shuffleArray(bank.filter(q => q.format !== 'recall'));
    const priority = (q: Question) => (states[q.id]?.attempted ? 2 : 0) + (q.sourceNumber && extension.has(q.sourceNumber) ? 0 : 1);
    ids = available.sort((a, b) => priority(a) - priority(b)).slice(0, 90).map(q => q.id);
  } else if (extra) {
    ids = shuffleArray(idsFor(day.extraNumbers))
      .sort((a, b) => Number(Boolean(states[a]?.attempted)) - Number(Boolean(states[b]?.attempted)))
      .slice(0, 2);
  } else if (day.day === 29) {
    const gradable = new Set(bank.filter(q => q.format !== 'recall').map(q => q.id));
    const pending = getPendingMistakeIds(states).sort((a, b) =>
      (states[b]?.lastAttemptAt ?? '').localeCompare(states[a]?.lastAttemptAt ?? ''));
    ids = [...new Set([...mockReview, ...reviewCandidates(lastResult), ...pending])].filter(id => gradable.has(id)).slice(0, 5);
    const fallback = idsFor(day.sourceNumbers).filter(id => !ids.includes(id));
    if (ids.length === 0) ids = fallback;
    else if (ids.length < 3) ids.push(...fallback.slice(0, 3 - ids.length));
  } else {
    ids = idsFor(day.sourceNumbers);
  }
  const session = createPracticeSession(bank, states, {
    kind: 'random', mode: exam ? 'exam' : 'study', count: ids.length, questionIds: ids,
    preserveOrder: !exam,
  });
  return { ...session, studyDay: day.day, planVersion: PLAN_VERSION, studyExtra: extra };
}
