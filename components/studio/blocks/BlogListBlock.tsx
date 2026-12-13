'use client';

import { memo } from 'react';
import type { BlogListBlock as BlogListBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: BlogListBlockData;
  context: BlockRenderContext;
}

export const BlogListBlock = memo(function BlogListBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, count, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div
        className="sc-container"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'calc(var(--d-unit, 8px) * 3)',
        }}
      >
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div
          className={block.variant === 'cards' ? 'sc-grid-3' : undefined}
          style={
            block.variant === 'list'
              ? { display: 'flex', flexDirection: 'column', gap: 'calc(var(--d-unit, 8px) * 2)' }
              : undefined
          }
        >
          {Array.from({ length: count }, (_, idx) => (
            <article key={idx} className="sc-card">
              <h3 className="sc-h4">Post title</h3>
              <p className="sc-body sc-muted" style={{ marginTop: 6 }}>
                A short summary.
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
});
