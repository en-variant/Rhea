'use client';

import { memo } from 'react';
import type { ProductDetailBlock as ProductDetailBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: ProductDetailBlockData;
  context: BlockRenderContext;
}

export const ProductDetailBlock = memo(function ProductDetailBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { title, price, description, buttonLabel, background, spacing } =
    block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-grid-2">
        <div className="sc-image-box" style={{ minHeight: 220 }}>
          Image
        </div>
        <div className="sc-stack">
          <h2 className="sc-h2">{title}</h2>
          <div className="sc-h3" style={{ color: 'var(--d-primary)' }}>
            {price}
          </div>
          {description ? <p className="sc-body sc-muted">{description}</p> : null}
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
