import { useEffect, useMemo, useState } from 'react';
import { getDueNumbers, rateRecall, todayNumber, type RecallProgress } from '../domain/recall';
import type { Question } from '../types';
import { RecallCard } from './RecallCard';
import { RecallIndex } from './RecallIndex';
import { Chip } from './ui/Chip';
import { Icon } from './ui/Icons';
import { Pressable } from './ui/Pressable';
import { ProgressBar } from './ui/ProgressBar';
import { V2Icon } from './ui/V2Icon';
import book from '../assets/v2/shell-study-book.svg';

const GROUP_SIZE = 5;

interface RecallViewProps {
  questions: Question[];
  progress: RecallProgress;
  onChange: (progress: RecallProgress) => void;
  onBack: () => void;
}

interface ReviewBatch {
  numbers: number[];
  current: number;
  done: number[];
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

export function RecallView({ questions, progress, onChange, onBack }: RecallViewProps) {
  // The historic practice IDs have gaps. The numbered cards follow the detailed edition.
  const bank = useMemo(() => [...questions].sort((a, b) => a.sourceNumber! - b.sourceNumber!), [questions]);
  const [review, setReview] = useState<ReviewBatch | null>(null);
  const [finished, setFinished] = useState<number[] | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [today, setToday] = useState(todayNumber);
  const due = getDueNumbers(progress);
  const seen = Object.keys(progress.records).length;
  const current = review?.current ?? progress.at;
  const group = Math.floor((current - 1) / GROUP_SIZE);
  const first = group * GROUP_SIZE;
  const numbers = review?.numbers ?? bank.slice(first, first + GROUP_SIZE).map(q => q.sourceNumber!);
  const previous = review ? review.numbers[review.numbers.indexOf(current) - 1] : current - 1;
  const again = finished?.filter(n => progress.records[n].stage === 0) ?? [];
  const nextDue = due.filter(n => !finished?.includes(n));
  const nextReview = Math.min(...Object.values(progress.records).map(record => record.due ?? Infinity));

  useEffect(() => {
    // A home-screen app may stay open overnight.
    const refresh = () => setToday(todayNumber());
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, []);

  function startReview(ids: number[]) {
    const batch = ids.slice(0, GROUP_SIZE);
    setReview({ numbers: batch, current: batch[0], done: [] });
    setFinished(null);
    window.scrollTo(0, 0);
  }

  function goTo(number: number, fromIndex = false) {
    setIndexOpen(false);
    setFinished(null);
    if (review && !fromIndex) {
      setReview({ ...review, current: number });
    } else {
      setReview(null);
      onChange({ ...progress, at: number });
    }
    window.scrollTo(0, 0);
  }

  function rate(known: boolean) {
    const updated = rateRecall(progress, current, known);
    if (review) {
      // Keep this batch stable even when a card is no longer due after rating it.
      const done = [...review.done, current];
      const next = numbers.find(n => !done.includes(n));
      if (next) setReview({ ...review, current: next, done });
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

  function resume() {
    setReview(null);
    setFinished(null);
    window.scrollTo(0, 0);
  }

  const allSeen = seen === bank.length;
  const noReview = review && review.numbers.length === 0;
  const summary = finished && (
    <section className="space-y-4 rounded-3xl border-2 border-b-4 border-brand-line bg-brand-soft p-5 text-center" aria-live="polite">
      <img src={book} width={58} height={68} alt="" className="mx-auto" />
      <h1 className="text-xl font-bold">
        {review ? '这一轮复习完成了' : allSeen ? `${bank.length} 题都背过了！` : `这组 ${finished.length} 题背完了`}
      </h1>
      <p className="text-sm text-muted">{again.length ? `还要再背 · 第 ${again.join('、')} 题` : '这一组都记住了，可以休息一下。'}</p>
      {again.length > 0 && <Pressable block onClick={() => startReview(again)}>再背 {again.length} 题</Pressable>}
      {(review || allSeen) && nextDue.length > 0 && (
        <Pressable block variant="featured" onClick={() => startReview(nextDue)}>复习下一组</Pressable>
      )}
      <Pressable block variant={(review || allSeen) && nextDue.length ? 'neutral' : 'featured'} onClick={resume}>
        {allSeen ? '继续顺序背题' : review ? '继续背新题' : '下一组'}
      </Pressable>
    </section>
  );

  return (
    <div className="pb-6">
      <header className="app-safe-top app-sticky-top sticky z-30 -mx-5 flex items-center justify-between bg-app px-5 pb-2">
        <button type="button" aria-label="返回今日" onClick={onBack} className="-ml-2 flex min-h-14 items-center gap-2 rounded-xl pl-2 font-bold">
          <V2Icon name="back" />背题
        </button>
        <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-muted" onClick={() => setIndexOpen(true)}>
          <Icon name="grid-nine" size={18} />题号索引
        </button>
      </header>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <ProgressBar value={seen} max={bank.length} label="背题进度" className="flex-1" />
          <span className="text-sm font-bold tabular-nums text-brand-strong">已背 {seen} / {bank.length}</span>
        </div>
        <div role="group" aria-label="背题模式" className="grid grid-cols-2 gap-2">
          <Chip aria-pressed={!review} onClick={resume}>顺序背题</Chip>
          <Chip aria-pressed={!!review} onClick={() => startReview(due)}>待复习 {due.length}</Chip>
        </div>

        {summary ?? (noReview ? (
          <section className="space-y-4 rounded-3xl border-2 border-line p-5">
            <h1 className="text-xl font-bold">暂时没有到期的题</h1>
            <p className="text-sm text-muted">
              {Number.isFinite(nextReview) ? `下一次复习在 ${Math.max(0, nextReview - today)} 天后。` : '翻卡后点「再背」，就能在这里重温。'}
            </p>
            <Pressable block variant="featured" onClick={resume}>回到顺序背题</Pressable>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">{review ? '这轮复习' : <>第 {group + 1} 组 <span className="text-xs text-muted">/ {Math.ceil(bank.length / GROUP_SIZE)}</span></>}</p>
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
            <RecallCard key={`${review ? 'review' : 'regular'}-${current}`}
              question={bank[current - 1]} scenarioRange={scenarioRange(bank, current)}
              showChinese={progress.zh} onToggleChinese={() => onChange({ ...progress, zh: !progress.zh })}
              onPrevious={previous ? () => goTo(previous) : undefined} onRate={rate} indexOpen={indexOpen} />
          </>
        ))}
        <p className="text-center text-xs leading-relaxed text-muted">
          点「再背」可随时复习。记住后，复习间隔依次为 1、3、7 天。
        </p>
      </div>
      {indexOpen && <RecallIndex questions={bank} progress={progress} current={current}
        onSelect={n => goTo(n, true)} onClose={() => setIndexOpen(false)} />}
    </div>
  );
}
