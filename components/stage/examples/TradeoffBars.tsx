import { Clock, Wrench, Coins } from 'lucide-react';
import type { ChecklistOption } from '@/lib/schemas';

const levelLabels = ['Low', 'Medium', 'High'] as const;

interface TradeoffBarsProps {
  options: ChecklistOption[];
}

export function TradeoffBars({ options }: TradeoffBarsProps) {
  return (
    <section className={`grid gap-3 ${options.length > 1 ? 'md:grid-cols-2' : ''}`} aria-label="Option trade-offs">
      {options.map((option) => {
        const effort = Math.min(3, Math.max(1, option.effort));
        const level = levelLabels[effort - 1];
        return (
          <article key={option.id} className="space-y-3 rounded-xl border border-forest/15 bg-[#f7f2e5] p-3" aria-label={`Option ${option.id}: ${option.title}`}>
            <h3 className="text-sm font-semibold text-neutral-900">{option.title}</h3>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-neutral-900">Overall effort</span>
                <span className="text-neutral-800">{level}</span>
              </div>
              <span className="block h-3 overflow-hidden rounded-sm border border-neutral-400 bg-neutral-100" role="img" aria-label={`Overall effort: ${level}`}>
                <span className="block h-full bg-neutral-700" style={{ width: `${effort * 100 / 3}%` }} />
              </span>
              <p className="text-[11px] text-neutral-600">Effort only — not a price or duration estimate.</p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-neutral-900">What this usually means</h4>
              <dl className="mt-2 space-y-1.5 text-xs text-neutral-800">
                {([
                  { label: 'Time', value: option.time, Icon: Clock },
                  { label: 'Work', value: option.work, Icon: Wrench },
                  { label: 'Cost', value: option.cost, Icon: Coins },
                ] as const).map(({ label, value, Icon }) => (
                  <div key={label} className="grid grid-cols-[64px_minmax(0,1fr)] items-start gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-2">
                    <dt className="flex items-center gap-1.5 font-medium text-neutral-900">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </article>
        );
      })}
    </section>
  );
}
