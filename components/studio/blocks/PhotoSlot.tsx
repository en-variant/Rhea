'use client';

import { useState } from 'react';
import { buildUnsplashImageUrl } from '@/lib/studio/photos';
import type { BlockRenderContext } from './types';

interface PhotoSlotProps {
  slotId: string;
  context: BlockRenderContext;
  minHeight?: number;
  width?: number;
  aspectRatio?: string;
  className?: string;
  label?: string;
}

export function PhotoSlot({
  slotId,
  context,
  minHeight = 140,
  width = 800,
  aspectRatio = '4 / 3',
  className = '',
  label = 'Image',
}: PhotoSlotProps) {
  const photo = context.photos?.find((p) => p.slotId === slotId);
  const canPick = Boolean(context.photosEnabled && context.onPickPhoto);
  const [imgFailed, setImgFailed] = useState(false);

  const builtUrl = photo ? buildUnsplashImageUrl(photo.rawUrl, width) : '';

  if (photo && builtUrl && !imgFailed) {
    return (
      <div
        className={`sc-photo-wrap ${className}`}
        style={{
          position: 'relative',
          minHeight,
          aspectRatio,
          overflow: 'hidden',
          borderRadius: 'var(--d-radius)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={builtUrl}
          alt={photo.alt || 'Reference photo'}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            minHeight,
            objectFit: 'cover',
            display: 'block',
          }}
        />
        {canPick ? (
          <button
            type="button"
            className="sc-photo-pick-btn"
            onClick={(e) => {
              e.stopPropagation();
              context.onPickPhoto?.(slotId);
            }}
          >
            Choose a photo
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`sc-image-box ${className}`}
      style={{
        position: 'relative',
        minHeight,
        aspectRatio,
      }}
    >
      <span>{label}</span>
      {canPick ? (
        <button
          type="button"
          className="sc-photo-pick-btn"
          onClick={(e) => {
            e.stopPropagation();
            context.onPickPhoto?.(slotId);
          }}
        >
          Choose a photo
        </button>
      ) : null}
    </div>
  );
}
