'use client';

import { memo } from 'react';
import type { AnnouncementBarBlock as AnnouncementBarBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: AnnouncementBarBlockData;
  context: BlockRenderContext;
}

export const AnnouncementBarBlock = memo(function AnnouncementBarBlock({
  block,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { text, linkLabel, background, spacing } = block.props;

  return (
    <div
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
      style={{ paddingTop: 10, paddingBottom: 10 }}
    >
      <div
        className="sc-container sc-small"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <span>{text}</span>
        {linkLabel ? (
          <span style={{ textDecoration: 'underline', fontWeight: 600 }}>
            {linkLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
});
