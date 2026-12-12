'use client';

import { memo } from 'react';
import type { FeaturesBlock as FeaturesBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: FeaturesBlockData;
  context: BlockRenderContext;
}

export const FeaturesBlock = memo(function FeaturesBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, items, background, spacing } = block.props;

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

        {block.variant === 'cards' ? (
          <div className="sc-grid-3">
            {items.map((item, idx) => (
              <div key={idx} className="sc-card">
                <h3 className="sc-h4">{item.title}</h3>
                {item.text ? (
                  <p className="sc-body sc-muted" style={{ marginTop: 8 }}>
                    {item.text}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'calc(var(--d-unit, 8px) * 2)',
            }}
          >
            {items.map((item, idx) => (
              <div
                key={idx}
                className="sc-card"
                style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}
              >
                {block.variant === 'numbered' ? (
                  <span className="sc-h4" style={{ minWidth: 28 }}>
                    {idx + 1}.
                  </span>
                ) : null}
                <div>
                  <h3 className="sc-h4">{item.title}</h3>
                  {item.text ? (
                    <p className="sc-body sc-muted" style={{ marginTop: 4 }}>
                      {item.text}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
