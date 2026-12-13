'use client';

import { memo } from 'react';
import type { MapLocationBlock as MapLocationBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: MapLocationBlockData;
  context: BlockRenderContext;
}

export const MapLocationBlock = memo(function MapLocationBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, address, note, background, spacing } = block.props;

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-grid-2">
        <div className="sc-stack">
          {heading ? <h2 className="sc-h2">{heading}</h2> : null}
          <p className="sc-body" style={{ fontWeight: 600 }}>
            {address}
          </p>
          {note ? <p className="sc-small sc-muted">{note}</p> : null}
        </div>
        <div className="sc-image-box" style={{ minHeight: 160 }}>
          Map placeholder
        </div>
      </div>
    </section>
  );
});
