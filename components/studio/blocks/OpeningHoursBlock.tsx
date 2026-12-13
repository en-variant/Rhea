'use client';

import { memo } from 'react';
import type { OpeningHoursBlock as OpeningHoursBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: OpeningHoursBlockData;
  context: BlockRenderContext;
}

export const OpeningHoursBlock = memo(function OpeningHoursBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, items, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div className="sc-card sc-stack">
          {items.map((row, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                borderBottom:
                  idx < items.length - 1
                    ? '1px solid var(--d-border)'
                    : 'none',
                paddingBottom: idx < items.length - 1 ? 8 : 0,
              }}
            >
              <span className="sc-body" style={{ fontWeight: 600 }}>
                {row.day}
              </span>
              <span className="sc-body sc-muted">{row.hours}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
