'use client';

import { memo, useState } from 'react';
import type { ShopGridBlock as ShopGridBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: ShopGridBlockData;
  context: BlockRenderContext;
}

export const ShopGridBlock = memo(function ShopGridBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, count, buttonLabel, background, spacing } = block.props;
  const [clickedIndex, setClickedIndex] = useState<number | null>(null);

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
        <div className={block.variant === 'grid4' ? 'sc-grid-4' : 'sc-grid-3'}>
          {Array.from({ length: count }, (_, idx) => (
            <div
              key={idx}
              className="sc-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div
                className="sc-image-box"
                style={{ aspectRatio: '4 / 3' }}
                aria-label="Image"
              >
                Image
              </div>
              <h3 className="sc-h4">Product name</h3>
              <p className="sc-small sc-muted" style={{ margin: 0 }}>
                Price
              </p>
              {buttonLabel ? (
                <button
                  type="button"
                  className="sc-btn sc-btn-primary"
                  onClick={() => {
                    if (context.preview) setClickedIndex(idx);
                  }}
                >
                  {buttonLabel}
                </button>
              ) : null}
              {context.preview && clickedIndex === idx ? (
                <p role="status" className="sc-small" style={{ margin: 0, fontWeight: 600 }}>
                  Demo only
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
