'use client';

import { memo, useState } from 'react';
import type { FaqBlock as FaqBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: FaqBlockData;
  context: BlockRenderContext;
}

export const FaqBlock = memo(function FaqBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, items, background, spacing } = block.props;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <div className="sc-stack">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="sc-card" style={{ padding: 0 }}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    if (context.preview) {
                      setOpenIdx(isOpen ? null : idx);
                    }
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 0,
                    color: 'inherit',
                    font: 'inherit',
                    fontWeight: 600,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span>{item.question}</span>
                  <span aria-hidden="true">{isOpen ? '-' : '+'}</span>
                </button>
                {isOpen ? (
                  <div
                    className="sc-small sc-muted"
                    style={{ padding: '0 16px 14px' }}
                  >
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});
