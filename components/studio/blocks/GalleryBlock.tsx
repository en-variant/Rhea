'use client';

import { memo } from 'react';
import type { GalleryBlock as GalleryBlockData } from '@/lib/studio/schema';
import { PhotoSlot } from './PhotoSlot';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: GalleryBlockData;
  context: BlockRenderContext;
}

const RATIO_MAP: Record<'1:1' | '4:3' | '16:9', string> = {
  '1:1': '1 / 1',
  '4:3': '4 / 3',
  '16:9': '16 / 9',
};

export const GalleryBlock = memo(function GalleryBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, count, ratio, background, spacing } = block.props;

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
            <PhotoSlot
              key={idx}
              slotId={`${block.id}:gallery-${idx}`}
              context={context}
              aspectRatio={RATIO_MAP[ratio]}
              minHeight={130}
              width={600}
            />
          ))}
        </div>
      </div>
    </section>
  );
});
