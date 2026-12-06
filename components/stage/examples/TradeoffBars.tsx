import { CheckCircle2 } from 'lucide-react';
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
          <article key={option.id} className="space-y-3 border border-neutral-300 bg-white p-3" aria-label={`Option ${option.id}: ${option.title}`}>
            <h3 className="text-sm font-semibold text-neutral-900">{option.title}</h3>
            <div className="space-y-2">
              {(['Time', 'Work', 'Cost'] as const).map((label) => (
                <div key={label} className="grid grid-cols-[52px_1fr_54px] items-center gap-2 text-xs">
                  <span className="text-neutral-900">{label}</span>
                  <span className="h-3 overflow-hidden rounded-sm border border-neutral-400 bg-[#f7f5ef]" role="img" aria-label={`${label}: ${level}`}>
                    <span className="block h-full bg-[#1F4D3A]" style={{ width: `${effort * 33.333}%` }} />
                  </span>
                  <span className="text-neutral-800">{level}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-neutral-900">What this usually means</h4>
              <ul className="mt-1 space-y-1 text-xs text-neutral-800">
                {[option.time, option.work, option.cost].map((meaning, index) => (
                  <li key={`${option.id}-${index}`} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14352A]" aria-hidden="true" />
                    <span>{meaning}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        );
      })}
    </section>
  );
}
