'use client';

import { memo } from 'react';
import type { CardGridBlock as CardGridBlockData } from '@/lib/studio/schema';
import { PhotoSlot } from './PhotoSlot';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: CardGridBlockData;
  context: BlockRenderContext;
}

export const CardGridBlock = memo(function CardGridBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, columns, items, background, spacing } = block.props;
  const gridClass =
    columns === 4 ? 'sc-grid-4' : columns === 2 ? 'sc-grid-2' : 'sc-grid-3';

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
            <article key={idx} className="sc-card-editorial">
              <PhotoSlot
                slotId={`${block.id}:card-${idx}`}
                context={context}
                minHeight={132}
                width={500}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <h3 className="sc-h4">{item.title}</h3>
                {block.variant === 'withPrice' && item.price ? (
                  <span className="sc-small" style={{ fontWeight: 700 }}>
                    {item.price}
                  </span>
                ) : null}
              </div>
              {item.text ? (
                <p className="sc-small sc-muted">{item.text}</p>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
});
