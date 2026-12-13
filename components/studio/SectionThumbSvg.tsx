'use client';

import { memo } from 'react';
import type { BlockType } from '@/lib/studio/schema';
import { getThumbSpec, type ThumbRect } from '@/lib/studio/thumbs';

const TONE_FILL: Record<ThumbRect['tone'], string> = {
  strong: '#1B4332',
  mid: '#9CAFA3',
  soft: '#E6E2D6',
  accent: '#B8432F',
};

export const SectionThumbSvg = memo(function SectionThumbSvg({
  type,
}: {
  type: BlockType;
}) {
  const spec = getThumbSpec(type);
  return (
    <div
      aria-hidden="true"
      className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-forest/15 bg-creamSoft/60 p-2"
    >
      <svg
        viewBox="0 0 170 72"
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        <rect
          x={0}
          y={0}
          width={170}
          height={72}
          rx={6}
          fill="#FAF8F2"
        />
        {spec.rects.map((r, idx) => (
          <rect
            key={idx}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.rx ?? 2}
            fill={TONE_FILL[r.tone]}
          />
        ))}
      </svg>
    </div>
  );
});
