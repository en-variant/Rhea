'use client';

import { Button } from '@/components/ui/Button';


import { motion, useReducedMotion } from 'framer-motion';
import type { ChecklistOption, ChecklistTopic, OptionId } from '@/lib/schemas';
import { differenceHours, formatHours } from '@/lib/cost';
import { CostPanel } from './CostPanel';
import { OptionExample } from './OptionStage';
import { OptionReferenceView } from './OptionContent';

interface CompareViewProps {
  options: [ChecklistOption, ChecklistOption];
  onUnpin: (optionId: OptionId) => void;
  onChoose: (option: ChecklistOption) => void;
  topic?: ChecklistTopic;
  seenZoom?: boolean;
  onZoomComplete?: () => void;
}

export function CompareView({ options, onUnpin, onChoose, topic, seenZoom = true, onZoomComplete = () => undefined }: CompareViewProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const [first, second] = options;
  const difference = differenceHours(first.typicalHours, second.typicalHours);
  let differenceCopy = 'No estimate yet. Ask your freelancer.';
  if (difference) {
    if (Math.abs(difference.low) < 1 && Math.abs(difference.high) < 1) {
      differenceCopy = `Option ${second.id} takes about the same time as Option ${first.id}.`;
    } else if (difference.low >= 0 && difference.high >= 0) {
      differenceCopy = `Option ${second.id} takes about ${formatHours(difference.low)} to ${formatHours(difference.high)} more hours than Option ${first.id}.`;
    } else if (difference.low <= 0 && difference.high <= 0) {
      differenceCopy = `Option ${second.id} takes about ${formatHours(Math.abs(difference.high))} to ${formatHours(Math.abs(difference.low))} fewer hours than Option ${first.id}.`;
    } else {
      differenceCopy = `The typical hours for Option ${first.id} and Option ${second.id} overlap.`;
    }
  }

  return (
    <div className="space-y-3" aria-label="Option comparison">
      <div className="grid grid-cols-1 gap-3 min-[1280px]:grid-cols-2">
        {options.map((option, index) => (
          <motion.section
            key={option.id}
            layout
            layoutId={`stage-option-${option.id}`}
            initial={{ opacity: 0, x: reducedMotion ? 0 : index === 0 ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.25 }}
            className="min-w-0 border border-neutral-300 bg-white p-3"
            aria-label={`Option ${option.id} comparison`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-medium text-neutral-900">Option {option.id}</h3>
              <Button type="button" onClick={() => onUnpin(option.id)} className="border border-neutral-400 px-2 py-1 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1F4D3A]">Unpin</Button>
            </div>
            {topic ? <OptionReferenceView topic={topic} option={option} seenZoom={seenZoom} onZoomComplete={onZoomComplete} /> : <OptionExample option={option} />}
            {!option.aiDrafted && <CostPanel option={option} />}
            <Button type="button" onClick={() => onChoose(option)} className="mt-3 border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Choose this</Button>
          </motion.section>
        ))}
      </div>
      <p className="border-t border-neutral-300 pt-3 text-sm text-neutral-900" aria-live="polite">{options.some((option) => option.aiDrafted) ? 'No estimate yet. Ask your freelancer.' : differenceCopy}</p>
    </div>
  );
}
