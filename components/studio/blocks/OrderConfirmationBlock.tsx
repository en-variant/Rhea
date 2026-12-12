'use client';

import { memo } from 'react';
import type { OrderConfirmationBlock as OrderConfirmationBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: OrderConfirmationBlockData;
  context: BlockRenderContext;
}

export const OrderConfirmationBlock = memo(function OrderConfirmationBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, message, currency, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack" style={{ maxWidth: 640 }}>
        <div
          className="sc-small"
          style={{
            display: 'inline-block',
            alignSelf: 'flex-start',
            padding: '4px 10px',
            borderRadius: 'var(--d-radius)',
            border: '1px solid var(--d-border)',
            background: 'var(--d-surface)',
            fontWeight: 600,
          }}
        >
          Demo only. No payment is taken.
        </div>
        <div className="sc-card sc-stack">
          {heading ? <h2 className="sc-h2">{heading}</h2> : null}
          {message ? <p className="sc-body sc-muted">{message}</p> : null}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid var(--d-border)',
              paddingTop: 10,
              fontWeight: 700,
            }}
          >
            <span className="sc-small">Order #DEMO-1042</span>
            <span className="sc-small">{currency}24.00</span>
          </div>
        </div>
      </div>
    </section>
  );
});
