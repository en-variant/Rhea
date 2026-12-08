'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ChecklistOption, ChecklistTopic, RegionId } from '@/lib/schemas';
import { Camera } from './Camera';
import { previewRegistry } from './registry';
import { ProcessStrip } from './examples/ProcessStrip';
import { TradeoffBars } from './examples/TradeoffBars';
import { TopicIllustration } from './examples/TopicIllustration';

interface OptionContentProps {
  topic: ChecklistTopic;
  options: ChecklistOption[];
  seenZoom: boolean;
  onZoomComplete: () => void;
}

export function OptionContent({ topic, options, seenZoom, onZoomComplete }: OptionContentProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const [hasInteracted, setHasInteracted] = useState(false);
  const markInteracted = () => setHasInteracted(true);
  if (topic.kind === 'process') {
    return (
      <div onPointerDownCapture={markInteracted} onKeyDownCapture={markInteracted}>
        <InteractionHint visible={!hasInteracted} />
        <div className="mb-3 space-y-3">{options.map(option => <TopicIllustration key={option.id} topic={topic} option={option} />)}</div>
        <ProcessStrip topic={topic} options={options} />
      </div>
    );
  }
  if (topic.kind === 'tradeoff') {
    return (
      <div onPointerDownCapture={markInteracted} onKeyDownCapture={markInteracted}>
        <InteractionHint visible={!hasInteracted} />
        <div className="mb-3 space-y-3">{options.map(option => <TopicIllustration key={option.id} topic={topic} option={option} />)}</div>
        <TradeoffBars options={options} />
      </div>
    );
  }
  const option = options[0];
  const preview = option?.preview;
  if (options.length === 1 && option && preview && topic.region !== 'none') {
    const Example = previewRegistry[preview.component];
    return (
      <div onPointerDownCapture={markInteracted} onKeyDownCapture={markInteracted}>
        <h3 className="mb-2 text-sm font-semibold text-neutral-900">Option {option.id}: {option.title}</h3>
        <InteractionHint visible={!hasInteracted} />
        <Camera
          key={`${topic.id}-${option.id}`}
          region={topic.region as RegionId}
          seenZoom={seenZoom}
          onComplete={onZoomComplete}
          explainer={topic.whatIsThis}
        >
          <Example props={preview.props} compact optionId={option.id} />
        </Camera>
      </div>
    );
  }
  return (
    <div
      className="grid gap-3 sm:grid-cols-2"
      aria-label="Visual option examples"
      onPointerDownCapture={markInteracted}
      onKeyDownCapture={markInteracted}
    >
      <InteractionHint visible={!hasInteracted} className="col-span-full" />
      {options.map((option, index) => {
        const initialX = reducedMotion ? 0 : index === 0 ? -16 : 16;
        return (
          <motion.section
            key={option.id}
            layout
            layoutId={`stage-option-${option.id}`}
            initial={{ opacity: 0, x: initialX }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.25 }}
            className="min-w-0 border border-neutral-300 bg-white p-3"
            aria-label={`Option ${option.id}: ${option.title}`}
          >
            <h3 className="mb-2 text-sm font-semibold text-neutral-900">{option.title}</h3>
            <OptionReferenceView topic={topic} option={option} seenZoom={seenZoom} onZoomComplete={onZoomComplete} />
          </motion.section>
        );
      })}
    </div>
  );
}

export function OptionReferenceView({
  topic,
  option,
  seenZoom,
  onZoomComplete,
}: {
  topic: ChecklistTopic;
  option: ChecklistOption;
  seenZoom: boolean;
  onZoomComplete: () => void;
}) {
  const reference = option.reference;
  let content: React.ReactNode;
  if (reference && 'kind' in reference && reference.kind === 'process') content = <ProcessStrip topic={topic} options={[option]} />;
  else if (reference && 'kind' in reference && reference.kind === 'tradeoff') content = <TradeoffBars options={[option]} />;
  else {
  const preview = reference && 'component' in reference ? reference : option.preview;
  if (!preview) content = <p className="text-sm text-neutral-800">{option.work}</p>;
  else {
    const Example = previewRegistry[preview.component];
    if (!reference) content = <Example props={preview.props} compact optionId={option.id} />;
    else {
      const region = ({ nav: 'header', form: 'form', pageTabs: 'content', blog: 'content', shop: 'content', hero: 'hero' } as const)[preview.component];
      content = <Camera region={region} seenZoom={seenZoom} onComplete={onZoomComplete} explainer={topic.whatIsThis}><Example props={preview.props} compact optionId={option.id} /></Camera>;
    }
  }
  }
  return <div className="space-y-2">{content}{option.aiDrafted && <p className="flex flex-wrap items-center gap-2 text-xs text-neutral-800"><span>No estimate yet. Ask your freelancer.</span><span className="border border-[#D9A441] bg-[#FFF8E7] px-2 py-1 font-medium text-[#14352A]">AI-drafted effect</span></p>}</div>;
}

function InteractionHint({
  visible,
  className = '',
}: {
  visible: boolean;
  className?: string;
}) {
  if (!visible) return null;
  return (
    <p className={`mb-2 inline-flex items-center gap-2 text-xs text-neutral-700 ${className}`}>
      <span className="h-2 w-2 rounded-full bg-[#1F4D3A]" aria-hidden="true" />
      Try clicking
    </p>
  );
}
