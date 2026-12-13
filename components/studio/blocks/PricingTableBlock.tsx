'use client';

import { memo, useState } from 'react';
import type { PricingTableBlock as PricingTableBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: PricingTableBlockData;
  context: BlockRenderContext;
}

export const PricingTableBlock = memo(function PricingTableBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, currency, items, background, spacing } = block.props;
  const [yearly, setYearly] = useState(false);

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {heading ? <h2 className="sc-h2">{heading}</h2> : null}
          {block.variant === 'toggle' ? (
            <button
              type="button"
              className="sc-btn sc-btn-secondary"
              aria-pressed={yearly}
              onClick={() => {
                if (context.preview) setYearly((v) => !v);
              }}
            >
              {yearly ? 'Yearly billing' : 'Monthly billing'}
            </button>
          ) : null}
        </div>
        <div className={items.length === 2 ? 'sc-grid-2' : 'sc-grid-3'}>
          {items.map((plan, idx) => (
            <article key={idx} className="sc-card sc-stack">
              <h3 className="sc-h4">{plan.name}</h3>
              <div className="sc-h2" style={{ color: 'var(--d-primary)' }}>
                {currency}
                {plan.price}
              </div>
              {plan.description ? (
                <p className="sc-small sc-muted">{plan.description}</p>
              ) : null}
              <button type="button" className="sc-btn sc-btn-primary">
                {plan.buttonLabel}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
});
