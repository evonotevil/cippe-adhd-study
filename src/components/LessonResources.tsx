import sourceBranches from '../data/resourceBranches.json';
import { LESSON_READINGS, overviewTitles } from '../data/lessonResources';

const materialBase = `${import.meta.env.BASE_URL}study-materials/`;
const linkClass = 'block min-h-11 rounded-lg px-2 py-3 text-sm font-bold text-brand-strong underline decoration-brand-line underline-offset-4';
const summaryClass = 'min-h-11 cursor-pointer py-3 text-sm font-bold';

interface MapNode {
  text: string;
  children?: MapNode[];
}

function MapBranch({ node }: { node: MapNode }) {
  return (
    <li className="break-words border-l-2 border-brand-line pl-3 text-sm leading-relaxed">
      {node.children?.length ? (
        <details>
          <summary className="min-h-11 cursor-pointer whitespace-pre-line py-2">{node.text}</summary>
          <ul className="space-y-2 pb-2">
            {node.children.map((child, index) => <MapBranch key={index} node={child} />)}
          </ul>
        </details>
      ) : <p className="whitespace-pre-line py-1">{node.text}</p>}
    </li>
  );
}

export function LessonResources({ day }: { day: number }) {
  const reading = LESSON_READINGS[day];
  if (!reading) return null;

  return (
    <details className="rounded-xl border border-line bg-surface px-4">
      <summary className={summaryClass}>本考点的讲义、导图与原文</summary>
      <div className="space-y-3 pb-4">
        <div>
          <h4 className="text-sm font-bold">讲义</h4>
          {reading.lectures.map(([label, book, page]) => (
            <a key={label} className={linkClass} target="_blank" rel="noreferrer" href={`${materialBase}lecture-${book}.pdf#page=${page}`}>
              {label} · 第 {page} 页
            </a>
          ))}
        </div>
        {reading.law.length > 0 && (
          <div>
            <h4 className="text-sm font-bold">GDPR 双语法条</h4>
            {reading.law.map(([label, page]) => (
              <a key={label} className={linkClass} target="_blank" rel="noreferrer" href={`${materialBase}gdpr-en-zh.pdf#page=${page}`}>
                {label} · 第 {page} 页
              </a>
            ))}
          </div>
        )}
        <div>
          <h4 className="text-sm font-bold">思维导图</h4>
          {reading.branches.map((key) => {
            const { source, branch } = sourceBranches[key];
            return (
              <details key={key} className="border-b border-line">
                <summary className={summaryClass}>{source} · 本课分支</summary>
                <p className="pb-2 text-sm font-bold">{branch.text}</p>
                {'children' in branch && (
                  <ul className="space-y-1 pb-2">
                    {branch.children.map((child, index) => <MapBranch key={index} node={child} />)}
                  </ul>
                )}
              </details>
            );
          })}
          <a className={linkClass} target="_blank" rel="noreferrer" href={`${materialBase}${reading.overview}.jpg`}>
            {overviewTitles[reading.overview]} · 查看原图
          </a>
        </div>
      </div>
    </details>
  );
}
