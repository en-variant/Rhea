'use client';

import { memo } from 'react';
import type { StatsBlock as StatsBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: StatsBlockData;
  context: BlockRenderContext;
}

export const StatsBlock = memo(function StatsBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, items, background, spacing } = block.props;
  const gridClass = block.variant === 'four' ? 'sc-grid-4' : 'sc-grid-3';

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div className={gridClass}>
          {items.map((item, idx) => (
            <div key={idx} className="sc-card sc-stack" style={{ textAlign: 'center' }}>
              <div className="sc-h1" style={{ color: 'var(--d-primary)' }}>
                {item.value}
              </div>
              <div className="sc-small sc-muted">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
