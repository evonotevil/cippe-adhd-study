import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { RECALL_CUES } from '../data/recallCues';
import { getDueNumbers, type RecallProgress } from '../domain/recall';
import type { Question } from '../types';
import { Chip } from './ui/Chip';

type IndexFilter = 'all' | 'unread' | 'due';

interface RecallIndexProps {
  questions: Question[];
  progress: RecallProgress;
  current: number;
  onSelect: (number: number) => void;
  onClose: () => void;
}

const FILTERS: { id: IndexFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'unread', label: '未背' },
  { id: 'due', label: '待复习' },
];

function questionNumber(question: Question, fallback: number) {
  return question.sourceNumber ?? fallback + 1;
}

export function RecallIndex({ questions, progress, current, onSelect, onClose }: RecallIndexProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<IndexFilter>('all');
  const dueNumbers = useMemo(() => new Set(getDueNumbers(progress)), [progress]);
  const normalizedQuery = query.trim().toLocaleLowerCase();

  const filteredQuestions = useMemo(() => questions.filter((question, index) => {
    const number = questionNumber(question, index);
    if (filter === 'unread' && progress.records[number]) return false;
    if (filter === 'due' && !dueNumbers.has(number)) return false;
    if (!normalizedQuery) return true;
    if (/^\d+$/.test(normalizedQuery)) return Number(normalizedQuery) === number;

    const cue = RECALL_CUES[number]?.cue ?? '';
    return [
      question.question,
      question.questionZh,
      question.topic,
      cue,
      ...question.options,
      ...(question.optionsZh ?? []),
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
  }), [dueNumbers, filter, normalizedQuery, progress.records, questions]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    currentRef.current?.scrollIntoView({ block: 'center' });
    if (window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  const counts: Record<IndexFilter, number> = {
    all: questions.length,
    unread: questions.filter((question, index) => !progress.records[questionNumber(question, index)]).length,
    due: dueNumbers.size,
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto flex max-h-[88dvh] w-[calc(100%-24px)] max-w-[620px] flex-col overflow-hidden rounded-[24px] border-2 border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/40"
    >
      <header className="shrink-0 space-y-4 border-b-2 border-line bg-surface px-4 pb-4 pt-5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-xl font-bold leading-7">题号索引</h2>
            <p id={descriptionId} className="mt-1 text-xs leading-[18px] text-muted">
              输入题号或关键词，直接跳到想背的题。
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭题号索引"
            onClick={onClose}
            className="-mr-1 -mt-1 grid min-h-11 min-w-11 place-items-center rounded-xl text-2xl leading-none text-muted hover:bg-surface-soft"
          >
            ×
          </button>
        </div>

        <input
          ref={searchRef}
          type="search"
          inputMode="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && filteredQuestions.length === 1) {
              onSelect(filteredQuestions[0].sourceNumber!);
            }
          }}
          placeholder="搜索题号、中英文题干或速记"
          aria-label="搜索题目"
          className="v2-field min-h-12"
        />

        <div className="grid grid-cols-3 gap-2" role="group" aria-label="题目范围">
          {FILTERS.map(({ id, label }) => (
            <Chip key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label} {counts[id]}
            </Chip>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        {filteredQuestions.length > 0 ? (
          <div
            className={'grid gap-2 ' + (normalizedQuery ? 'grid-cols-1' : 'grid-cols-5 sm:grid-cols-8')}
            aria-label="题目列表"
          >
            {filteredQuestions.map((question) => {
              const originalIndex = questions.indexOf(question);
              const number = questionNumber(question, originalIndex);
              const record = progress.records[number];
              const due = dueNumbers.has(number);
              const status = due ? '待复习' : record ? '已背' : '未背';
              const active = number === current;
              const tone = due
                ? 'border-warning-line bg-warning-soft text-warning-ink'
                : record
                  ? 'border-brand-line bg-brand-soft text-brand-strong'
                  : 'border-line bg-surface text-muted hover:bg-surface-soft';

              return (
                <button
                  key={number}
                  ref={active ? currentRef : undefined}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  aria-label={'第 ' + number + ' 题，' + status + (active ? '，当前题' : '')}
                  onClick={() => onSelect(number)}
                  className={
                    'min-h-11 min-w-0 rounded-xl border-2 font-bold ' + tone +
                    (active ? ' ring-2 ring-brand ring-offset-2 ring-offset-surface' : '') +
                    (normalizedQuery ? ' p-3 text-left' : ' px-1 text-sm tabular-nums')
                  }
                >
                  {normalizedQuery ? (
                    <>
                      <span className="block text-xs leading-[18px]">第 {number} 题 · {question.topic} · {status}</span>
                      <span lang="en" className="mt-1 block line-clamp-2 text-sm font-semibold leading-[22px] text-ink">
                        {question.question}
                      </span>
                    </>
                  ) : number}
                </button>
              );
            })}
          </div>
        ) : (
          <p role="status" className="rounded-[20px] border-2 border-line bg-surface-soft p-5 text-sm leading-[22px] text-muted">
            没有符合条件的题目。
          </p>
        )}
      </div>
    </dialog>
  );
}
