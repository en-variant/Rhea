'use client';

import { memo } from 'react';
import type { FooterBlock as FooterBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: FooterBlockData;
  context: BlockRenderContext;
}

export const FooterBlock = memo(function FooterBlock({ block }: Props) {
  const renderAttr = useRenderCountAttr();
  const { siteName, copyright, background, spacing } = block.props;

  return (
    <footer
      {...renderAttr}
      className="sc-section sc-footer"
      data-bg={background}
      data-spacing={spacing}
      style={{ borderTop: 'var(--d-border-w) solid var(--d-border)' }}
    >
      <div
        className="sc-container"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'calc(var(--d-unit, 8px) * 2)',
        }}
      >
        {block.variant === 'columns' ? (
          <div className="sc-grid-3">
            {[0, 1, 2].map((col) => (
              <div
                key={col}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                <div
                  style={{
                    height: 12,
                    width: '60%',
                    borderRadius: 4,
                    backgroundColor: 'var(--d-border)',
                  }}
                />
                <div
                  style={{
                    height: 10,
                    width: '80%',
                    borderRadius: 4,
                    backgroundColor: 'var(--d-border)',
                    opacity: 0.65,
                  }}
                />
                <div
                  style={{
                    height: 10,
                    width: '70%',
                    borderRadius: 4,
                    backgroundColor: 'var(--d-border)',
                    opacity: 0.65,
                  }}
                />
              </div>
            ))}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {siteName ? <span className="sc-h4">{siteName}</span> : null}
          {copyright ? (
            <span className="sc-small sc-muted">{copyright}</span>
          ) : null}
        </div>
      </div>
    </footer>
  );
});
