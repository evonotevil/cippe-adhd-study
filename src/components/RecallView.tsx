import { useMemo, useState } from 'react';
import {
  getDueNumbers, getSprintBatch, getSprintSchedule, rateRecall,
  RECALL_GROUP_SIZE as GROUP_SIZE, type RecallProgress,
} from '../domain/recall';
import { useRecallDay } from '../hooks/useRecallDay';
import { buildWeightedNewCardOrder } from '../data/domainWeights';
import type { Question } from '../types';
import { shuffleArray } from '../utils/helpers';
import { RecallCard } from './RecallCard';
import { RecallIndex } from './RecallIndex';
import { RecallPlanButton, RecallPlanDialog } from './RecallPlan';
import { Chip } from './ui/Chip';
import { Icon } from './ui/Icons';
import { Pressable } from './ui/Pressable';
import { ProgressBar } from './ui/ProgressBar';
import { V2Icon } from './ui/V2Icon';
import book from '../assets/v2/shell-study-book.svg';

interface RecallViewProps {
  questions: Question[];
  progress: RecallProgress;
  onChange: (progress: RecallProgress) => void;
  onBack: () => void;
}

interface CardBatch {
  numbers: number[];
  current: number;
  done: number[];
  remaining?: number[];
}

function shuffledReview(ids: number[]) {
  const order = shuffleArray(ids);
  if (order.length > 1 && order.every((n, i) => n === ids[i])) order.push(order.shift()!);
  return order;
}

function scenarioRange(bank: Question[], number: number) {
  const scenario = bank[number - 1].scenario;
  if (!scenario) return;
  let first = number;
  let last = number;
  while (bank[first - 2]?.scenario === scenario) first--;
  while (bank[last]?.scenario === scenario) last++;
  if (first !== last) return `${first}–${last}`;
}

export function RecallView(props: RecallViewProps) {
  const today = useRecallDay();
  return <RecallSession key={today} {...props} today={today} />;
}

function RecallSession({ questions, progress, onChange, onBack, today }: RecallViewProps & { today: number }) {
  // The historic practice IDs have gaps. The numbered cards follow the detailed edition.
  const bank = useMemo(() => [...questions].sort((a, b) => a.sourceNumber! - b.sourceNumber!), [questions]);
  const [task, tomorrow] = getSprintSchedule(progress, bank.length, today);
  const [inPlan, setInPlan] = useState(!!task);
  const [planOpen, setPlanOpen] = useState(false);
  const [batch, setBatch] = useState<CardBatch | null>(null);
  const [finished, setFinished] = useState<number[] | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const newCardOrder = useMemo(() => buildWeightedNewCardOrder(bank.length), [bank.length]);
  const queued = inPlan ? getSprintBatch(progress, bank.length, today, newCardOrder) : null;
  const session = batch ?? (queued && { numbers: queued.numbers, current: queued.numbers[0], done: [] });
  const due = getDueNumbers(progress);
  const seen = Object.keys(progress.records).length;
  const current = session?.current ?? progress.at;
  const group = Math.floor((current - 1) / GROUP_SIZE);
  const first = group * GROUP_SIZE;
  const numbers = session?.numbers ?? bank.slice(first, first + GROUP_SIZE).map(q => q.sourceNumber!);
  const previous = session ? session.numbers[session.numbers.indexOf(current) - 1] : current - 1;
  const again = finished?.filter(n => progress.records[n].stage === 0) ?? [];
  const nextDue = batch?.remaining ?? due.filter(n => !finished?.includes(n));
  const nextReview = Math.min(...Object.values(progress.records).map(record => record.due ?? Infinity));

  function resume(plan: boolean) {
    setInPlan(plan);
    setBatch(null);
    setFinished(null);
    window.scrollTo(0, 0);
  }

  function applyPlan(sprint: RecallProgress['sprint']) {
    setPlanOpen(false);
    onChange({ ...progress, sprint });
    resume(!!sprint);
  }

  function openReview(order: number[], remaining = order.slice(GROUP_SIZE)) {
    // Keep the rest of this round intact, even if a card gets marked "再背".
    const subset = order.slice(0, GROUP_SIZE);
    setInPlan(false);
    setBatch({ numbers: subset, current: subset[0], done: [], remaining });
    setFinished(null);
    window.scrollTo(0, 0);
  }

  function continueReview(retry?: number[]) {
    const tail = batch?.remaining ?? shuffledReview(nextDue);
    if (retry) openReview(shuffledReview(retry), tail);
    else openReview(tail);
  }

  function goTo(number: number, fromIndex = false) {
    setIndexOpen(false);
    setFinished(null);
    if (session && !fromIndex) {
      setBatch({ ...session, current: number });
    } else {
      setInPlan(false);
      setBatch(null);
      onChange({ ...progress, at: number });
    }
    window.scrollTo(0, 0);
  }

  function rate(known: boolean) {
    const updated = rateRecall(progress, current, known, today);
    if (session) {
      // Keep this batch stable even when a card is no longer due after rating it.
      const done = [...session.done, current];
      const next = numbers.find(n => !done.includes(n));
      if (inPlan && !progress.records[current]) {
        updated.at = bank.find(q => !updated.records[q.sourceNumber!])?.sourceNumber ?? 1;
      }
      if (next) setBatch({ ...session, current: next, done });
      else setFinished(numbers);
    } else {
      const unseen = (n: number) => !updated.records[n];
      const next = numbers.find(n => n > current && unseen(n)) ?? numbers.find(unseen);
      if (next) {
        updated.at = next;
      } else if (seen === bank.length && current < numbers[numbers.length - 1]) {
        updated.at = current + 1;
      } else {
        const remaining = bank.filter(q => unseen(q.sourceNumber!));
        updated.at = remaining.find(q => q.sourceNumber! > current)?.sourceNumber
          ?? remaining[0]?.sourceNumber ?? (current % bank.length) + 1;
        setFinished(numbers);
      }
    }
    onChange(updated);
    window.scrollTo(0, 0);
  }

  const allSeen = seen === bank.length;
  const review = !inPlan && !!batch;
  const noReview = review && batch.numbers.length === 0;
  const summary = inPlan && task && (finished || !queued) ? (
    <section className="space-y-4 rounded-3xl border-2 border-b-4 border-brand-line bg-brand-soft p-5 text-center" aria-live="polite">
      <img src={book} width={58} height={68} alt="" className="mx-auto" />
      <h1 className="text-xl font-bold">
        {queued ? '这组背完了' : allSeen ? `${bank.length} 题都背过了！` : '今天的计划完成了！'}
      </h1>
      <p className="text-sm">今天复习了 {task.reviewDone} 道旧题，背了 {task.newDone} 道新题。</p>
      {again.length > 0 && <p className="text-sm text-muted">第 {again.join('、')} 题已放入「待复习」。</p>}
      {queued ? (
        <Pressable block variant="featured" onClick={() => resume(true)}>
          {queued.type === 'review' ? '继续复习' : '继续背新题'} · {queued.numbers.length} 题
        </Pressable>
      ) : (
        <>
          {tomorrow && <p className="text-sm text-muted">明天复习 {tomorrow.reviewGoal} 道旧题，背 {tomorrow.newGoal} 道新题。</p>}
          <Pressable block variant="featured" onClick={onBack}>回到首页</Pressable>
          {due.length > 0 && <Pressable block onClick={() => openReview(shuffledReview(due))}>再复习 {Math.min(GROUP_SIZE, due.length)} 题</Pressable>}
        </>
      )}
    </section>
  ) : finished && (
    <section className="space-y-4 rounded-3xl border-2 border-b-4 border-brand-line bg-brand-soft p-5 text-center" aria-live="polite">
      <img src={book} width={58} height={68} alt="" className="mx-auto" />
      <h1 className="text-xl font-bold">
        {review ? '这一轮复习完成了' : allSeen ? `${bank.length} 题都背过了！` : `这组 ${finished.length} 题背完了`}
      </h1>
      <p className="text-sm text-muted">{again.length ? `还要再背 · 第 ${again.join('、')} 题` : '这一组都记住了，可以休息一下。'}</p>
      {again.length > 0 && <Pressable block onClick={() => continueReview(again)}>再背 {again.length} 题</Pressable>}
      {(review || allSeen) && nextDue.length > 0 && (
        <Pressable block variant="featured" onClick={() => continueReview()}>复习下一组</Pressable>
      )}
      <Pressable block variant={(review || allSeen) && nextDue.length ? 'neutral' : 'featured'} onClick={() => resume(false)}>
        {allSeen ? '继续顺序背题' : review ? '继续背新题' : '下一组'}
      </Pressable>
    </section>
  );

  const planButton = <RecallPlanButton plan={progress.sprint} task={task} onClick={() => setPlanOpen(true)} />;
  const overall = <span className="text-sm font-bold tabular-nums text-brand-strong">已背 {seen} / {bank.length}</span>;
  return (
    <div className={task ? 'recall-with-plan pb-6' : 'pb-6'}>
      <header className="app-safe-top app-sticky-top sticky z-30 -mx-5 bg-app px-5 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-x-1">
          <button type="button" aria-label="返回今日" onClick={onBack} className="-ml-2 flex min-h-14 items-center gap-2 rounded-xl pl-2 font-bold">
            <V2Icon name="back" />背题
          </button>
          {task && overall}
          <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-muted" onClick={() => setIndexOpen(true)}>
            <Icon name="grid-nine" size={18} />题号索引
          </button>
        </div>
        {task && planButton}
      </header>
      <div className="space-y-4">
        {!task && <>
          <div className="flex items-center gap-3">
            <ProgressBar value={seen} max={bank.length} label="背题进度" className="flex-1" />
            {overall}
          </div>
          {planButton}
        </>}
        <div role="group" aria-label="背题模式" className={`grid gap-2 ${task ? 'grid-cols-[1fr_1fr_auto]' : 'grid-cols-2'}`}>
          {task && <Chip aria-pressed={inPlan} onClick={() => resume(true)}>今日计划</Chip>}
          <Chip aria-pressed={!inPlan && !review} onClick={() => resume(false)}>顺序背题</Chip>
          <Chip aria-pressed={review} onClick={() => openReview(shuffledReview(due))}>待复习 {due.length}</Chip>
        </div>

        {summary ?? (noReview ? (
          <section className="space-y-4 rounded-3xl border-2 border-line p-5">
            <h1 className="text-xl font-bold">暂时没有到期的题</h1>
            <p className="text-sm text-muted">
              {Number.isFinite(nextReview) ? `下一次复习在 ${Math.max(0, nextReview - today)} 天后。` : '翻卡后点「再背」，就能在这里重温。'}
            </p>
            <Pressable block variant="featured" onClick={() => resume(false)}>回到顺序背题</Pressable>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">{review || queued?.type === 'review' ? '乱序复习'
                : inPlan ? '背新题' : <>第 {group + 1} 组 <span className="text-xs text-muted">/ {Math.ceil(bank.length / GROUP_SIZE)}</span></>}</p>
              <div className="flex gap-1.5" role="group" aria-label="本组题号">
                {numbers.map(n => {
                  const tone = n === current ? 'border-brand-shadow bg-brand-soft text-brand-soft-ink'
                    : due.includes(n) ? 'border-warning-line bg-warning-soft text-warning-ink'
                    : progress.records[n] ? 'border-brand-line bg-brand-soft text-brand-soft-ink' : 'border-line text-muted';
                  return (
                    <button type="button" key={n} onClick={() => goTo(n)} aria-label={`第 ${n} 题`}
                      aria-current={n === current ? 'step' : undefined}
                      className={`min-h-11 min-w-9 rounded-xl border-2 px-1 text-sm font-bold tabular-nums min-[410px]:min-w-11 ${tone}`}>
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
            <RecallCard key={`${inPlan ? 'plan' : review ? 'review' : 'regular'}-${current}`}
              question={bank[current - 1]} scenarioRange={scenarioRange(bank, current)}
              showChinese={progress.zh} onToggleChinese={() => onChange({ ...progress, zh: !progress.zh })}
              onPrevious={previous ? () => goTo(previous) : undefined} onRate={rate} indexOpen={indexOpen || planOpen} />
          </>
        ))}
        <p className="text-center text-xs leading-relaxed text-muted">
          {inPlan ? '「待复习」包含所有到期题。完成今天的目标就可以休息，剩下的题会留在列表里。'
            : '点「再背」可随时复习。记住后，复习间隔依次为 1、3、7 天。'}
        </p>
      </div>
      {planOpen && <RecallPlanDialog progress={progress} total={bank.length} today={today}
        onApply={applyPlan} onClose={() => setPlanOpen(false)} />}
      {indexOpen && <RecallIndex questions={bank} progress={progress} current={current}
        onSelect={n => goTo(n, true)} onClose={() => setIndexOpen(false)} />}
    </div>
  );
}
