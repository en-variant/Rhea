'use client';

import { memo } from 'react';
import type { TestimonialsBlock as TestimonialsBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: TestimonialsBlockData;
  context: BlockRenderContext;
}

export const TestimonialsBlock = memo(function TestimonialsBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, items, background, spacing } = block.props;
  const isSingle = block.variant === 'quote';

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        {isSingle && items[0] ? (
          <blockquote className="sc-card sc-stack" style={{ margin: 0 }}>
            <p className="sc-h3">“{items[0].quote}”</p>
            <footer className="sc-small sc-muted">
              {items[0].author}
              {items[0].role ? `, ${items[0].role}` : ''}
            </footer>
          </blockquote>
        ) : (
          <div className="sc-grid-2">
            {items.map((item, idx) => (
              <blockquote key={idx} className="sc-card sc-stack" style={{ margin: 0 }}>
                <p className="sc-body">“{item.quote}”</p>
                <footer className="sc-small sc-muted">
                  {item.author}
                  {item.role ? `, ${item.role}` : ''}
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
