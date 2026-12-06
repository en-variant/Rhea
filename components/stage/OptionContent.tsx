'use client';

import type { ChecklistOption, ChecklistTopic, RegionId } from '@/lib/schemas';
import { Camera } from './Camera';
import { previewRegistry } from './registry';
import { ProcessStrip } from './examples/ProcessStrip';
import { TradeoffBars } from './examples/TradeoffBars';

interface OptionContentProps {
  topic: ChecklistTopic;
  options: ChecklistOption[];
  seenZoom: boolean;
  onZoomComplete: () => void;
}

export function OptionContent({ topic, options, seenZoom, onZoomComplete }: OptionContentProps) {
  if (topic.kind === 'process') return <ProcessStrip topic={topic} options={options} />;
  if (topic.kind === 'tradeoff') return <TradeoffBars options={options} />;
  const option = options[0];
  const preview = option?.preview;
  if (options.length === 1 && option && preview && topic.region !== 'none') {
    const Example = previewRegistry[preview.component];
    return (
      <Camera
        key={`${topic.id}-${option.id}`}
        region={topic.region as RegionId}
        seenZoom={seenZoom}
        onComplete={onZoomComplete}
        explainer={topic.whatIsThis}
      >
        <Example props={preview.props} compact optionId={option.id} forCamera />
      </Camera>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-label="Visual option examples">
      {options.map((option) => {
        const Example = option.preview ? previewRegistry[option.preview.component] : null;
        return (
          <section key={option.id} className="min-w-0 border border-neutral-300 bg-white p-3" aria-label={`Option ${option.id}: ${option.title}`}>
            <h3 className="mb-2 text-sm font-semibold text-neutral-900">{option.title}</h3>
            {Example && option.preview
              ? <Example props={option.preview.props} compact optionId={option.id} />
              : <p className="text-sm text-neutral-800">{option.work}</p>}
          </section>
        );
      })}
    </div>
  );
}
