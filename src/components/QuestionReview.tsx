import type { ReactNode } from 'react';
import type { Question } from '../types';
import { splitOption } from '../utils/questionText';

export function ChineseText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <span lang="zh-CN" className="mt-1 block whitespace-pre-line break-words text-sm font-medium leading-relaxed text-muted">{children}</span>;
}

export function QuestionReview({ question, answer }: { question: Question; answer?: string }) {
  return (
    <div className="space-y-4 pt-3">
      <div>
        <p lang="en" className="whitespace-pre-line font-bold">{question.question}</p>
        <ChineseText>{question.questionZh}</ChineseText>
      </div>
      {question.scenario && (
        <div>
          <p lang="en" className="whitespace-pre-line">{question.scenario}</p>
          <ChineseText>{question.scenarioZh}</ChineseText>
        </div>
      )}
      {question.format === 'recall' && <h3 className="font-bold">参考答案</h3>}
      <ol className="space-y-2">
        {question.options.map((option, index) => {
          const { letter, text } = splitOption(option);
          const zh = question.optionsZh?.[index];
          return (
            <li key={letter} className="rounded-lg border border-line p-3">
              <p lang="en">{question.format !== 'recall' && `${letter}. `}{text}</p>
              {zh && <ChineseText>{splitOption(zh).text}</ChineseText>}
            </li>
          );
        })}
      </ol>
      {question.format !== 'recall' && <p className="font-bold text-brand-strong">{answer && `你的答案 ${answer} · `}正确答案 {question.correctAnswer}</p>}
      <p className="whitespace-pre-line">{question.explanation}</p>
      {question.explanationEn && <p lang="en" className="whitespace-pre-line">{question.explanationEn}</p>}
      {question.explanationImage && <img loading="lazy" src={question.explanationImage} alt="详细版讲义中的罚款分级对照表" className="h-auto max-w-full" />}
    </div>
  );
}
