'use client';

import { BriefcaseBusiness, Check, CircleDashed, Code2, FileText, Palette, Rocket, Users } from 'lucide-react';
import type { ChecklistOption, ChecklistTopic } from '@/lib/schemas';

const steps = [
  { name: 'Brief', Icon: FileText, explanation: 'Agree on the goals and the decisions that guide the work.' },
  { name: 'Content', Icon: FileText, explanation: 'Gather the words and assets needed for the work.' },
  { name: 'Design', Icon: Palette, explanation: 'Shape and review the visual direction.' },
  { name: 'Build', Icon: Code2, explanation: 'Prepare and assemble the agreed deliverables.' },
  { name: 'Review', Icon: BriefcaseBusiness, explanation: 'Check the work together and request agreed changes.' },
  { name: 'Launch', Icon: Rocket, explanation: 'Hand over the approved work for use.' },
] as const;

const ownerInfo = {
  client: { label: 'Client', Icon: Users },
  freelancer: { label: 'Freelancer', Icon: Code2 },
  both: { label: 'Both', Icon: Users },
};

interface ProcessStripProps {
  topic: ChecklistTopic;
  options: ChecklistOption[];
}

export function ProcessStrip({ topic, options }: ProcessStripProps) {
  return (
    <section className="space-y-4" aria-label="Project process">
      {options.map((option) => {
        const owner = ownerInfo[option.process?.owner ?? 'both'];
        const OwnerIcon = owner.Icon;
        const additions = option.process?.adds ?? [];
        return (
          <div key={option.id} className="@container space-y-2 rounded-xl border border-forest/15 bg-[#f7f2e5] p-3" aria-label={`Option ${option.id}: ${option.title}`}>
            <h3 className="text-sm font-semibold text-neutral-900">{option.title}</h3>
            <div className="grid grid-cols-2 gap-2 @sm:grid-cols-3 @xl:grid-cols-6">
              {steps.map(({ name, Icon, explanation }) => {
                const added = additions.includes(name);
                const details = `${option.work}. ${topic.whatIsThis}`;
                const tooltipId = `${topic.id}-${option.id}-${name}-explanation`;
                return (
                  <div key={name} className="group relative min-w-0" tabIndex={0} aria-describedby={tooltipId}>
                    <div className={`flex min-h-[92px] flex-col items-center justify-center gap-1 border px-1 py-2 text-center ${added ? 'border-[#333333] bg-[#e5e5e5]' : 'border-neutral-300 bg-[#f5f5f5]'}`}>
                      <Icon className="h-4 w-4 text-[#262626]" aria-hidden="true" />
                      <span className="text-[11px] font-medium text-neutral-900">{name}</span>
                      {added ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#262626]"><Check className="h-3 w-3" aria-hidden="true" /> + Adds time</span>
                      ) : <span className="text-[10px] text-neutral-700">Included</span>}
                      <span className="inline-flex items-center gap-1 text-[9px] text-neutral-700">
                        <OwnerIcon className="h-3 w-3" aria-hidden="true" />
                        {owner.label}
                      </span>
                    </div>
                    <span id={tooltipId} role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-44 -translate-x-1/2 rounded border border-neutral-400 bg-white p-2 text-left text-[11px] leading-snug text-neutral-900 opacity-0 shadow-md group-hover:opacity-100 group-focus-within:opacity-100">
                      {explanation} {details}
                    </span>
                  </div>
                );
              })}
            </div>
            {option.process?.waitsOn && (
              <p className="inline-flex items-center gap-1 text-xs text-neutral-800">
                <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                Waits on {option.process.waitsOn === 'client' ? 'the client' : 'the freelancer'}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
