'use client';

import { memo } from 'react';
import type { VideoSectionBlock as VideoSectionBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: VideoSectionBlockData;
  context: BlockRenderContext;
}

export const VideoSectionBlock = memo(function VideoSectionBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, caption, background, spacing } = block.props;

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
          className="sc-image-box"
          style={{ minHeight: 220, aspectRatio: '16 / 9' }}
        >
          Video placeholder
        </div>
        {caption ? <p className="sc-small sc-muted">{caption}</p> : null}
      </div>
    </section>
  );
});
