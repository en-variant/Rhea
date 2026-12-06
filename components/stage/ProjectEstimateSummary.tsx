import type { Answer, ChecklistTopic } from '@/lib/schemas';
import { chosenEstimates, summarizeChosenEstimates } from '@/lib/cost';

export function ProjectEstimateSummary({ topics, answers }: { topics: ChecklistTopic[]; answers: Answer[] }) {
  const summary = summarizeChosenEstimates(topics, answers);
  if (!summary) return null;
  const hasDraft = chosenEstimates(topics, answers).some((item) => item.option.hoursVerified === false);
  return (
    <p className="flex flex-wrap items-center gap-2 border border-neutral-300 bg-white p-3 text-sm text-neutral-900">
      {summary}
      {hasDraft && <span className="border border-[#D9A441] bg-[#FFF8E7] px-2 py-1 text-xs font-medium text-[#14352A]">Draft estimate</span>}
    </p>
  );
}
