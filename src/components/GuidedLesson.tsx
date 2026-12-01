import { useRef, useState } from 'react';
import { LESSON_WALKTHROUGHS } from '../data/lessonWalkthroughs';
import { STUDY_DAYS, type StudyDay } from '../data/studyPlan';
import { usePendingAction } from '../hooks/usePendingAction';
import { LessonResources } from './LessonResources';
import { Pressable } from './ui/Pressable';

const stages = ['recall', 'case', 'variation1', 'variation2', 'map'] as const;
type Stage = (typeof stages)[number];

interface GuidedLessonProps {
  lesson: StudyDay;
  resume: boolean;
  completed: boolean;
  onStart: (day: StudyDay, extra?: boolean) => Promise<void>;
}

export function GuidedLesson({ lesson, resume, completed, onStart }: GuidedLessonProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const { pendingKey, run } = usePendingAction();
  const previous = STUDY_DAYS.find(({ day }) => day === lesson.day - 1);
  const content = LESSON_WALKTHROUGHS[lesson.day];
  const stage = stages[stepIndex];
  const variation = stage === 'variation1' ? content.variations[0] : stage === 'variation2' ? content.variations[1] : undefined;
  const titles: Record<Stage, string> = {
    recall: previous ? '先回顾昨天的考点' : '第一天 · 热身回忆',
    case: '今天的案例', variation1: '原创变式 1 / 2', variation2: '原创变式 2 / 2', map: '本课思维导图',
  };
  const nextLabels: Record<Stage, string> = {
    recall: '进入今天的案例', case: '试第 1 道变式', variation1: '试第 2 道变式', variation2: '打开本课导图', map: '',
  };
  const go = (index: number) => {
    setStepIndex(index);
    setRevealed(false);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: 'start' });
    });
  };
  const startPractice = (extra = false) => void run(extra ? 'extra' : 'main', () => onStart(lesson, extra));
  const needsReveal = (stage === 'recall' || Boolean(variation)) && !revealed;

  return (
    <section className="space-y-4 rounded-[20px] border-2 border-brand-line bg-brand-soft p-4 sm:p-5" aria-labelledby="guided-heading">
      <p className="text-xs font-bold text-brand-strong">本课导学 · {stepIndex + 1} / {stages.length}</p>
      <h2 id="guided-heading" ref={heading} tabIndex={-1} className="scroll-mt-24 text-xl font-bold">{titles[stage]}</h2>
      {stage === 'recall' && (
        <>
          {previous && <p className="text-sm text-muted">第 {previous.day} 天 · {previous.title}</p>}
          <p className="text-base font-bold leading-relaxed">{previous?.recall ?? '一本隐私手册上写着 Directive，另一本写着 Regulation。遇到欧洲法律名称时，你会先查哪两个信息？'}</p>
          <p className="text-sm text-muted">合上笔记，用一句话回答。</p>
          {revealed && <p className="rounded-xl bg-surface p-4 text-sm leading-relaxed">{previous?.recallAnswer ?? '先查制定框架和适用时点，再看法律形式。指令通常需要成员国转化，条例直接适用。今天会用两份手册练这个判断。'}</p>}
        </>
      )}
      {stage === 'case' && (
        <>
          <p className="text-sm text-muted">先要懂什么 · {lesson.prerequisite}</p>
          <p className="rounded-xl bg-surface p-4 text-sm leading-relaxed">{content.context}</p>
          <ol className="list-decimal space-y-3 pl-6 text-sm leading-relaxed">
            {content.walkthrough.map((line) => <li key={line}>{line}</li>)}
          </ol>
          <LessonResources day={lesson.day} />
          <aside className="rounded-xl border border-info-line bg-info-soft p-4">
            <h3 className="font-bold text-info-accent">题库怎么问</h3>
            <p className="mt-1 text-sm leading-relaxed">{lesson.examPrompt}</p>
          </aside>
        </>
      )}
      {variation && (
        <>
          <details className="rounded-xl bg-surface px-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">回看原例</summary>
            <p className="pb-4 text-sm leading-relaxed">{content.context}</p>
          </details>
          <p className="rounded-xl bg-info-soft p-4 text-sm leading-relaxed"><strong>只改一个条件。</strong> {variation.change}</p>
          <p className="font-bold leading-relaxed">{variation.question}</p>
          {revealed && <p className="rounded-xl bg-surface p-4 text-sm leading-relaxed">{variation.answer}</p>}
        </>
      )}
      {stage === 'map' && (
        <>
          <h3 className="font-bold text-brand-strong">{lesson.title}</h3>
          <ul className="ml-2 space-y-2 border-l-2 border-brand-line pl-4">
            {content.map.map((line) => <li key={line} className="rounded-xl bg-surface p-3 text-sm font-bold">{line}</li>)}
          </ul>
          <LessonResources day={lesson.day} />
          {lesson.day === 30 && (
            <details className="rounded-xl bg-surface px-4">
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">明天的闭卷回顾</summary>
              <p className="pb-2 text-sm font-bold">{lesson.recall}</p>
              <details className="pb-4 text-sm"><summary className="cursor-pointer py-2">查看回忆提示</summary>{lesson.recallAnswer}</details>
            </details>
          )}
        </>
      )}
      {stage === 'map' ? (
        <section className="space-y-3 border-t border-brand-line pt-4" aria-label="今日练习">
          <h3 className="font-bold">对应英文练习</h3>
          <p className="text-sm leading-relaxed text-muted">{lesson.day === 28
            ? '90 道选择题 · 建议单独预留 150 分钟 · 交卷后查看解析'
            : lesson.day === 29 ? '优先练近期错题或没把握的题。备选原题号：' + lesson.sourceNumbers.join('、')
            : '详细版原题号 · ' + lesson.sourceNumbers.join('、')}</p>
          <Pressable block variant="featured" disabled={pendingKey !== null} loading={pendingKey === 'main'} onClick={() => startPractice()}>
            {resume ? '继续这组英文练习' : lesson.day === 28 ? '开始英文模考' : '开始对应英文练习'}
          </Pressable>
        </section>
      ) : needsReveal ? (
        <Pressable block variant="featured" onClick={() => setRevealed(true)}>{stage === 'recall' ? '查看回忆提示' : '查看解析'}</Pressable>
      ) : (
        <Pressable block variant="featured" onClick={() => go(stepIndex + 1)}>{nextLabels[stage]}</Pressable>
      )}
      {(stage === 'map' || (completed && stage === 'recall')) && lesson.extraNumbers.length > 0 && (
        <details className="rounded-xl bg-surface px-4">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">拓展练习 · {lesson.extraNumbers.length} 道可选题</summary>
          <p className="mb-3 text-sm text-muted">详细版原题号 · {lesson.extraNumbers.join('、')}</p>
          <Pressable block className="mb-3" variant="neutral" disabled={pendingKey !== null} loading={pendingKey === 'extra'} onClick={() => startPractice(true)}>抽取拓展题</Pressable>
        </details>
      )}
      {resume && stage !== 'map' && <Pressable block variant="neutral" disabled={pendingKey !== null} onClick={() => startPractice()}>继续未完成的英文练习</Pressable>}
      {completed && !resume && stage === 'recall' && <Pressable block variant="neutral" onClick={() => go(stages.length - 1)}>回看导图和英文练习</Pressable>}
      {stepIndex > 0 && <button type="button" onClick={() => go(stepIndex - 1)} className="min-h-11 px-2 text-sm font-bold text-muted">← 上一步</button>}
    </section>
  );
}
