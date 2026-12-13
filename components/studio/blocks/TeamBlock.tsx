'use client';

import { memo } from 'react';
import type { TeamBlock as TeamBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: TeamBlockData;
  context: BlockRenderContext;
}

export const TeamBlock = memo(function TeamBlock({ block }: Props) {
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
        <div className={block.variant === 'list' ? 'sc-stack' : 'sc-grid-3'}>
          {items.map((item, idx) => (
            <div key={idx} className="sc-card sc-stack">
              <div className="sc-image-box" style={{ minHeight: 110 }}>
                Image
              </div>
              <h3 className="sc-h4">{item.name}</h3>
              <p className="sc-small sc-muted">{item.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
