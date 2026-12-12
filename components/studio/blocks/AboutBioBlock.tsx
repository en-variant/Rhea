'use client';

import { memo } from 'react';
import type { AboutBioBlock as AboutBioBlockData } from '@/lib/studio/schema';
import { PhotoSlot } from './PhotoSlot';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: AboutBioBlockData;
  context: BlockRenderContext;
}

export const AboutBioBlock = memo(function AboutBioBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, body, background, spacing } = block.props;
  const imgFirst = block.variant === 'pictureLeft';

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-grid-2">
        {imgFirst ? (
          <PhotoSlot slotId={`${block.id}:about`} context={context} minHeight={200} width={800} />
        ) : null}
        <div className="sc-stack">
          {heading ? <h2 className="sc-h2">{heading}</h2> : null}
          {body ? <p className="sc-body">{body}</p> : null}
        </div>
        {!imgFirst ? (
          <PhotoSlot slotId={`${block.id}:about`} context={context} minHeight={200} width={800} />
        ) : null}
      </div>
    </section>
  );
});
