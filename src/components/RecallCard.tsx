import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RECALL_CUES } from '../data/recallCues';
import type { Question } from '../types';
import { splitOption } from '../utils/questionText';
import { ChineseText } from './QuestionReview';
import { Icon } from './ui/Icons';
import { Pressable } from './ui/Pressable';

interface RecallCardProps {
  question: Question;
  scenarioRange?: string;
  showChinese: boolean;
  onToggleChinese: () => void;
  onPrevious?: () => void;
  onRate: (known: boolean) => void;
  indexOpen: boolean;
}

function highlightNegatives(text: string) {
  return text.split(/\b(NOT|EXCEPT|LEAST|FALSE|INCORRECT|NEVER)\b/g).map((part, i) =>
    i % 2 === 0 ? part : <strong key={i} className="rounded bg-warning-soft px-1 text-warning-ink">{part}</strong>,
  );
}

function Prompt({ text, anchor }: { text: string; anchor: string }) {
  const index = text.indexOf(anchor);
  if (index === -1) return highlightNegatives(text);
  return (
    <>
      {highlightNegatives(text.slice(0, index))}
      <mark className="bg-transparent text-ink shadow-[inset_0_-0.34em_0_var(--ui-brand-line)] [box-decoration-break:clone]">
        {highlightNegatives(anchor)}
      </mark>
      {highlightNegatives(text.slice(index + anchor.length))}
    </>
  );
}

function AnswerOptions({ question, chinese, selected, onPick }: {
  question: Question;
  chinese: boolean;
  selected?: string;
  onPick?: (letter: string) => void;
}) {
  return (
    <ol className="space-y-2.5">
      {question.options.map((option, index) => {
        const { letter, text } = splitOption(option);
        const zh = question.optionsZh?.[index];
        const label = (
          <>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-current text-sm font-bold">{letter}</span>
            <span lang="en" className="min-w-0 whitespace-pre-line">{text}
              {chinese && zh && <ChineseText>{splitOption(zh).text}</ChineseText>}
            </span>
          </>
        );
        const tone = letter === question.correctAnswer ? 'border-brand-line bg-brand-soft'
          : letter === selected ? 'border-danger bg-danger-soft' : 'border-line';
        const layout = 'flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left text-base';
        return (
          <li key={letter}>
            {onPick
              ? <button type="button" onClick={() => onPick(letter)} className={`${layout} border-line hover:border-info`}>{label}</button>
              : <div className={`${layout} ${tone}`}>{label}</div>}
          </li>
        );
      })}
    </ol>
  );
}

export function RecallCard({ question, scenarioRange, showChinese, onToggleChinese, onPrevious, onRate, indexOpen }: RecallCardProps) {
  const [showOptions, setShowOptions] = useState(false);
  // An empty string means the learner recalled the answer without picking an option.
  const [selected, setSelected] = useState<string | null>(null);
  const revealed = selected !== null;
  const answerRef = useRef<HTMLDivElement>(null);
  const scenarioRef = useRef<HTMLDetailsElement>(null);
  const recallOnly = question.format === 'recall';
  const cue = RECALL_CUES[question.sourceNumber!];
  const answerIndex = question.options.findIndex(option => splitOption(option).letter === question.correctAnswer);
  const answerZh = question.optionsZh?.[answerIndex];

  useLayoutEffect(() => {
    if (!revealed) return;
    if (scenarioRef.current) scenarioRef.current.open = false;
    answerRef.current?.focus({ preventScroll: true });
    answerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [revealed]);

  useEffect(() => {
    if (indexOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.altKey || event.ctrlKey) return;
      if (event.target instanceof Element && event.target.closest('input,summary,a,dialog')) return;
      if (revealed && ['1', '2'].includes(event.key)) {
        onRate(event.key === '2');
      } else if (!revealed && event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        setSelected('');
      } else if (!revealed && showOptions && /^[a-d]$/i.test(event.key)) {
        setSelected(event.key.toUpperCase());
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [indexOpen, onRate, revealed, showOptions]);

  return (
    <article className="rounded-3xl border-2 border-b-[5px] border-line bg-surface [overflow-wrap:anywhere]">
      <div className="space-y-4 px-4 pt-3 pb-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted">
            <span className="rounded-lg bg-brand-soft px-2.5 py-1.5 text-brand-soft-ink">第 {question.sourceNumber} 题</span>
            {question.topic}
          </div>
          <button type="button" role="switch" aria-checked={showChinese} onClick={onToggleChinese}
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted">
            中文对照
            <span aria-hidden="true" className={`flex h-6 w-10 items-center rounded-full p-1 ${showChinese ? 'justify-end bg-brand' : 'bg-line-strong'}`}>
              <span className="size-4 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </div>
        <div>
          <h1 lang="en" className={`whitespace-pre-line font-bold [text-wrap:wrap] ${question.question.length > 240 ? 'app-question' : 'text-xl leading-relaxed'}`}>
            <Prompt text={question.question} anchor={cue.anchor} />
          </h1>
          {(showChinese || revealed) && <ChineseText>{question.questionZh}</ChineseText>}
        </div>
        {question.scenario && (
          <details ref={scenarioRef} className="rounded-xl border border-line bg-surface-soft px-3">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">
              {scenarioRange ? `共用情景 · 第 ${scenarioRange} 题` : '情景材料'}
            </summary>
            <div className="space-y-3 pb-4">
              <p lang="en" className="whitespace-pre-line leading-relaxed">{question.scenario}</p>
              {(showChinese || revealed) && <ChineseText>{question.scenarioZh}</ChineseText>}
            </div>
          </details>
        )}
        {revealed ? (
          <>
            <div ref={answerRef} tabIndex={-1} className="scroll-mb-28 space-y-2 rounded-2xl border border-brand-line bg-brand-soft p-4 focus-visible:outline-none">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand-soft-ink">
                {recallOnly ? '参考答案' : <>题库答案 <span className="rounded-lg bg-brand px-2 py-0.5 text-brand-ink">{question.correctAnswer}</span></>}
                {selected && (selected === question.correctAnswer ? '选对了' : <span className="text-danger-accent">你选了 {selected}</span>)}
              </p>
              <p lang="en" className="whitespace-pre-line text-lg font-bold">{splitOption(question.options[answerIndex]).text}</p>
              {answerZh && <ChineseText>{splitOption(answerZh).text}</ChineseText>}
            </div>
            <p className="text-base leading-relaxed"><strong className="mr-2 text-brand-strong">速记</strong>{cue.cue}</p>
            {cue.note && (
              <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-ink">
                {cue.note}
                {question.sourceNumber === 138 && <a className="ml-2 font-bold underline" target="_blank" rel="noreferrer" href="https://www.edpb.europa.eu/sme/be-compliant/be-compliant_en">查阅 EDPB 指引 ↗</a>}
              </p>
            )}
            <div className="divide-y divide-line border-t border-line">
              {!recallOnly && (
                <details>
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">对照全部选项</summary>
                  <div className="pb-3"><AnswerOptions question={question} chinese selected={selected} /></div>
                </details>
              )}
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">查看原题解析</summary>
                <div className="space-y-3 whitespace-pre-line text-base leading-relaxed">
                  <p>{question.explanation}</p>
                  {question.explanationEn && <p lang="en">{question.explanationEn}</p>}
                  {question.explanationImage && <img src={question.explanationImage} className="h-auto max-w-full" alt="详细版讲义中的罚款分级对照表" />}
                </div>
              </details>
            </div>
          </>
        ) : showOptions ? (
          <AnswerOptions question={question} chinese={showChinese} onPick={setSelected} />
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Icon name="sparkle" className="shrink-0 text-warning" size={18} />
            {recallOnly ? '闭卷回忆，试着用英文回答。' : '先想一个英文关键词，再看答案。'}
          </p>
        )}
      </div>
      <div className="app-safe-bottom sticky bottom-0 z-10 flex gap-2 rounded-b-[22px] border-t border-line bg-surface px-3 pt-3 sm:gap-3 sm:px-6 [&_.pressable]:px-1.5! [&_.pressable]:gap-1.5!">
        {revealed ? (
          <>
            <Pressable className="flex-1" onClick={() => onRate(false)} leading={<Icon name="refresh" size={17} />}>再背</Pressable>
            <Pressable className="flex-[1.3]" variant="featured" onClick={() => onRate(true)} trailing={<Icon name="check" size={19} />}>记住了</Pressable>
          </>
        ) : (
          <>
            {onPrevious && <Pressable aria-label="上一题" className="w-11 shrink-0" onClick={onPrevious}><Icon name="arrow-left" size={18} className="shrink-0" /></Pressable>}
            {!recallOnly && <Pressable className="flex-1" onClick={() => setShowOptions(!showOptions)}>{showOptions ? '收起选项' : '看选项'}</Pressable>}
            <Pressable className="flex-[1.3]" variant="featured" onClick={() => setSelected('')}>看答案 <Icon name="arrow-right" size={18} className="hidden min-[380px]:block" /></Pressable>
          </>
        )}
      </div>
    </article>
  );
}
