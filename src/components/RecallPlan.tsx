import { useEffect, useRef, useState } from 'react';
import { getDailyCounts, getSprintSchedule, type RecallProgress, type SprintDay, type SprintDays } from '../domain/recall';
import { Chip } from './ui/Chip';
import { Icon } from './ui/Icons';
import { Pressable } from './ui/Pressable';

type Plan = RecallProgress['sprint'];

interface PlanProps {
  progress: RecallProgress;
  total: number;
  today: number;
  onApply: (plan: Plan) => void;
  onClose: () => void;
}

function dayLabel(date: number) {
  const localDay = new Date(date * 86_400_000);
  return `${localDay.getUTCMonth() + 1}/${localDay.getUTCDate()}`;
}

function DailyMeter({ label, done, goal }: { label: '新题' | '复习'; done: number; goal: number }) {
  const fresh = label === '新题';
  const fill = goal ? Math.min(100, done / goal * 100) : 0;
  return (
    <span className={fresh ? 'text-brand-strong' : 'text-info-accent'}>
      <span className="flex flex-wrap items-center justify-between gap-x-1 tabular-nums">
        {label}
        <span>{goal ? `${done} / ${goal}` : '0 题'}</span>
      </span>
      <span aria-hidden="true" className={`mt-1 block h-1.5 overflow-hidden rounded-full ${fresh ? 'bg-brand-line' : 'bg-info-line'}`}>
        <span style={{ width: `${fill}%` }} className={`block h-full rounded-full motion-safe:transition-[width] ${fresh ? 'bg-brand' : 'bg-info'}`} />
      </span>
    </span>
  );
}

export function RecallPlanButton({ plan, task, onClick }: {
  plan: Plan; task?: SprintDay; onClick: () => void;
}) {
  if (plan && task) {
    const { done, left } = getDailyCounts(task);
    return (
      <button type="button" onClick={onClick} aria-haspopup="dialog"
        className="block w-full space-y-1.5 rounded-2xl border-2 border-b-4 border-info-line bg-info-soft px-3 py-2 text-left text-sm font-bold">
        <span className="flex flex-wrap items-center justify-between gap-x-1">
          <span aria-live="polite" aria-atomic="true" className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base">今日已学 {done} 题</span>
            <span className={left ? 'text-xs text-muted' : 'text-xs text-brand-strong'}>{left ? `还剩 ${left} 题` : '今日已完成'}</span>
          </span>
          <span className="flex items-center gap-0.5 text-xs text-info-accent">
            <span>第 {task.day}/{plan.days} 天</span><Icon name="chevron-right" size={16} />
            <span className="sr-only">查看背题计划</span>
          </span>
        </span>
        <span className="grid grid-cols-2 gap-5">
          <DailyMeter label="新题" done={task.newDone} goal={task.newGoal} />
          <DailyMeter label="复习" done={task.reviewDone} goal={task.reviewGoal} />
        </span>
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog"
      className="flex min-h-12 w-full flex-wrap items-center justify-between gap-1.5 rounded-2xl border-2 border-b-4 border-info-line bg-info-soft px-3 py-2 text-sm font-bold text-info-accent">
      <span className="flex items-center gap-2"><Icon name="calendar-check" size={20} />{plan ? '本轮计划已结束' : '5–7 天背题计划'}</span>
      <span className="flex items-center gap-1">{plan ? '重新安排' : '安排计划'}<Icon name="chevron-right" size={16} /></span>
    </button>
  );
}

export function RecallPlanDialog({ progress, total, today, onApply, onClose }: PlanProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { sprint } = progress;
  const [days, selectDays] = useState<SprintDays>(sprint?.days ?? 7);
  const current = sprint && today < sprint.start + sprint.days && days === sprint.days;
  const plan = current ? sprint : { days, start: today };
  const schedule = getSprintSchedule({ ...progress, sprint: plan }, total, today);
  const unseen = total - Object.keys(progress.records).length;
  const [task] = schedule;
  const { done, left } = getDailyCounts(task);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="recall-plan-title" onCancel={event => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto flex max-h-[90dvh] w-[calc(100%-24px)] max-w-[480px] flex-col overflow-hidden rounded-3xl border-2 border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/40">
      <header className="flex shrink-0 items-center justify-between px-5 pt-3">
        <h2 id="recall-plan-title" className="text-xl font-bold">背题计划</h2>
        <button type="button" aria-label="关闭背题计划" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-xl text-muted"><Icon name="close" /></button>
      </header>
      <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-5 pt-1 pb-3">
        <div className="space-y-1 text-sm" aria-live="polite">
          <p className="font-bold">今日目标 {task.newGoal + task.reviewGoal} 题 · 已学 {done} 题 · {left ? `还剩 ${left} 题` : '已完成'}</p>
          <p className="text-muted">{done > 0
            ? `已背 ${task.newDone} 道新题，复习了 ${task.reviewDone} 道旧题。`
            : unseen ? `题库还有 ${unseen} 道新题。每天先复习，再背新题。` : `${total} 道题都背过了，接下来专心复习。`}</p>
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="选择计划天数">
          {([5, 6, 7] as const).map(n => (
            <Chip key={n} aria-pressed={n === days} onClick={() => selectDays(n)}>{n} 天</Chip>
          ))}
        </div>
        <table className="w-full table-fixed text-center text-sm tabular-nums">
          <caption className="sr-only">{days} 天背题计划，每天的目标题数</caption>
          <thead className="text-xs text-muted">
            <tr><th scope="col" className="pb-2">进度</th><th scope="col" className="pb-2">日期</th><th scope="col" className="pb-2 text-info-accent">复习旧题</th><th scope="col" className="pb-2 text-brand-strong">背新题</th></tr>
          </thead>
          <tbody>
            {schedule.map(row => (
              <tr key={row.date} className={row.date === today ? 'bg-info-soft' : 'border-b border-line last:border-0'}>
                <th scope="row" className="rounded-l-xl py-2">{row.date === today ? '今天' : `第 ${row.day} 天`}</th>
                <td className="text-muted">{dayLabel(row.date)}</td>
                <td className="font-bold text-info-accent">{row.reviewGoal}</td>
                <td className="rounded-r-xl font-bold text-brand-strong">{row.newGoal}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="space-y-1 text-xs leading-relaxed text-muted">
          <p>先选「再背」和到期的旧题，再打乱顺序。新题按剩余天数平分。同一道题当天只计一次，额外复习不抵扣新题。</p>
          {sprint && !current && <p className="font-bold">从今天起重新排期，保留所有背题记录。</p>}
        </div>
      </div>
      <footer className="shrink-0 border-t border-line px-5 pt-3 pb-4">
        <Pressable block variant="featured" onClick={() => onApply(plan)}>
          {current ? '回到今日计划' : `开始 ${days} 天计划`}
        </Pressable>
        {sprint && <button type="button" onClick={() => onApply(undefined)} className="mt-1 min-h-11 w-full rounded-xl text-sm font-bold text-muted">结束计划，保留背题记录</button>}
      </footer>
    </dialog>
  );
}
