'use client';

import { memo } from 'react';
import type { HeroBlock as HeroBlockData } from '@/lib/studio/schema';
import { PhotoSlot } from './PhotoSlot';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: HeroBlockData;
  context: BlockRenderContext;
}

const RATIO_MAP: Record<'4:3' | '1:1' | '16:9', string> = {
  '4:3': '4 / 3',
  '1:1': '1 / 1',
  '16:9': '16 / 9',
};

export const HeroBlock = memo(function HeroBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const {
    headline,
    subtext,
    primaryLabel,
    secondaryLabel,
    imageRatio = '4:3',
    background,
    spacing,
  } = block.props;

  const isCentered = block.variant === 'centered';
  const hasImage = block.variant === 'imageLeft' || block.variant === 'imageRight';

  const textCol = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'calc(var(--d-unit, 8px) * 2.5)',
        alignItems: isCentered ? 'center' : 'flex-start',
        textAlign: isCentered ? 'center' : 'left',
        maxWidth: isCentered ? 760 : 'none',
        marginInline: isCentered ? 'auto' : undefined,
      }}
    >
      {headline ? <h1 className="sc-hero-display">{headline}</h1> : null}
      {subtext ? (
        <p
          className="sc-body sc-muted"
          style={{
            maxWidth: 540,
            fontSize: 'calc(var(--d-size-body, 16px) * 1.125)',
            lineHeight: 1.55,
          }}
        >
          {subtext}
        </p>
      ) : null}
      {primaryLabel || secondaryLabel ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'calc(var(--d-unit, 8px) * 1.5)',
            justifyContent: isCentered ? 'center' : 'flex-start',
            marginTop: 'calc(var(--d-unit, 8px) * 1)',
          }}
        >
          {primaryLabel ? (
            <button
              type="button"
              className="sc-btn sc-btn-primary"
              style={{ borderRadius: 999, paddingInline: 26 }}
            >
              {primaryLabel}
            </button>
          ) : null}
          {secondaryLabel ? (
            <button
              type="button"
              className="sc-btn sc-btn-secondary"
              style={{ borderRadius: 999, paddingInline: 24 }}
            >
              {secondaryLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  const imageCol = hasImage ? (
    <div className="sc-hero-media">
      <PhotoSlot
        slotId={`${block.id}:hero`}
        context={context}
        aspectRatio={RATIO_MAP[imageRatio]}
        minHeight={260}
        width={1200}
      />
    </div>
  ) : null;

  return (
    <section
      {...renderAttr}
      className="sc-section sc-hero"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container">
        {hasImage ? (
          <div className="sc-hero-split">
            {block.variant === 'imageLeft' ? (
              <>
                {imageCol}
                {textCol}
              </>
            ) : (
              <>
                {textCol}
                {imageCol}
              </>
            )}
          </div>
        ) : (
          textCol
        )}
      </div>
    </section>
  );
});
