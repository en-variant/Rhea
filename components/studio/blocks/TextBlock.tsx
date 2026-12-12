'use client';

import { memo } from 'react';
import type { TextBlock as TextBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: TextBlockData;
  context: BlockRenderContext;
}

export const TextBlock = memo(function TextBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, body, align, background, spacing } = block.props;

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
          textAlign: align,
          display: 'flex',
          flexDirection: 'column',
          gap: 'calc(var(--d-unit, 8px) * 2)',
        }}
      >
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        {body ? (
          block.variant === 'twoColumn' ? (
            <div className="sc-grid-2" style={{ alignItems: 'start' }}>
              <p className="sc-body">{body}</p>
              <p className="sc-body sc-muted">{body}</p>
            </div>
          ) : (
            <p className="sc-body" style={{ maxWidth: 680, marginInline: align === 'center' ? 'auto' : undefined }}>
              {body}
            </p>
          )
        ) : null}
      </div>
    </section>
  );
});
