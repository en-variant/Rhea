'use client';

import { memo } from 'react';
import type { CartBlock as CartBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: CartBlockData;
  context: BlockRenderContext;
}

export const CartBlock = memo(function CartBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, currency, buttonLabel, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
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
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div className="sc-card sc-stack">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              borderBottom: '1px solid var(--d-border)',
              paddingBottom: 10,
            }}
          >
            <span className="sc-body" style={{ fontWeight: 600 }}>
              Sample item × 1
            </span>
            <span className="sc-body">{currency}24.00</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              fontWeight: 700,
            }}
          >
            <span className="sc-body">Total</span>
            <span className="sc-body">{currency}24.00</span>
          </div>
          <div>
            <button type="button" className="sc-btn sc-btn-primary">
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
});
