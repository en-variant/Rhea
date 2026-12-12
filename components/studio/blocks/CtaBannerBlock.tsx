'use client';

import { memo } from 'react';
import type { CtaBannerBlock as CtaBannerBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: CtaBannerBlockData;
  context: BlockRenderContext;
}

export const CtaBannerBlock = memo(function CtaBannerBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, subtext, buttonLabel, background, spacing } = block.props;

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
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'calc(var(--d-unit, 8px) * 3)',
        }}
      >
        <div style={{ maxWidth: 600 }}>
          {heading ? <h2 className="sc-h2">{heading}</h2> : null}
          {subtext ? (
            <p className="sc-body sc-muted" style={{ marginTop: 8 }}>
              {subtext}
            </p>
          ) : null}
        </div>
        {buttonLabel ? (
          <button type="button" className="sc-btn sc-btn-primary">
            {buttonLabel}
          </button>
        ) : null}
      </div>
    </section>
  );
});
