'use client';

import { memo } from 'react';
import type { StepsBlock as StepsBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: StepsBlockData;
  context: BlockRenderContext;
}

export const StepsBlock = memo(function StepsBlock({ block }: Props) {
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
        <ol
          className={block.variant === 'timeline' ? 'sc-stack' : 'sc-grid-3'}
          style={{ listStyle: 'none', padding: 0, margin: 0 }}
        >
          {items.map((item, idx) => (
            <li key={idx} className="sc-card sc-stack">
              <span
                className="sc-small"
                style={{ fontWeight: 700, color: 'var(--d-primary)' }}
              >
                0{idx + 1}
              </span>
              <h3 className="sc-h4">{item.title}</h3>
              {item.text ? (
                <p className="sc-small sc-muted">{item.text}</p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
});
