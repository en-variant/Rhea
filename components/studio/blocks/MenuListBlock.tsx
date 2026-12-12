'use client';

import { memo } from 'react';
import type { MenuListBlock as MenuListBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: MenuListBlockData;
  context: BlockRenderContext;
}

export const MenuListBlock = memo(function MenuListBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, currency, items, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div
          className={
            block.variant === 'priceList' ? 'sc-stack' : 'sc-grid-2'
          }
        >
          {items.map((item, idx) => (
            <div key={idx} className="sc-card sc-stack">
              {block.variant === 'withPhotos' ? (
                <div className="sc-image-box" style={{ minHeight: 90 }}>
                  Image
                </div>
              ) : null}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  alignItems: 'baseline',
                }}
              >
                <h3 className="sc-h4">{item.name}</h3>
                <span className="sc-body" style={{ fontWeight: 700 }}>
                  {currency}
                  {item.price}
                </span>
              </div>
              {item.description ? (
                <p className="sc-small sc-muted">{item.description}</p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
