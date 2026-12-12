'use client';

import { memo } from 'react';
import type { LogoStripBlock as LogoStripBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: LogoStripBlockData;
  context: BlockRenderContext;
}

export const LogoStripBlock = memo(function LogoStripBlock({ block }: Props) {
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
        {heading ? (
          <h2 className="sc-small sc-muted" style={{ textAlign: 'center', fontWeight: 600 }}>
            {heading}
          </h2>
        ) : null}
        <div className="sc-grid-4">
          {items.map((name, idx) => (
            <div
              key={idx}
              className="sc-card sc-small"
              style={{ textAlign: 'center', fontWeight: 600 }}
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
