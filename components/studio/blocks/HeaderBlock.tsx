'use client';

import { memo, useRef, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import type { HeaderBlock as HeaderBlockData } from '@/lib/studio/schema';
import { useDismissOnOutside } from '../useDismissOnOutside';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: HeaderBlockData;
  context: BlockRenderContext;
}

export const HeaderBlock = memo(function HeaderBlock({ block, context }: Props) {
  const renderAttr = useRenderCountAttr();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  useDismissOnOutside(moreRef, moreOpen, () => setMoreOpen(false));
  const { siteName, navStyle, ctaLabel, background, spacing } = block.props;

  const HIDDEN_NAV_PAGES = new Set(['Cart', 'Checkout', 'Order confirmed']);
  const navPages = context.pageNames.filter((n) => !HIDDEN_NAV_PAGES.has(n));
  const hasCartPage = context.pageNames.includes('Cart');

  const visiblePages =
    navStyle === 'dropdown' ? navPages.slice(0, 4) : navPages;
  const overflowPages =
    navStyle === 'dropdown' ? navPages.slice(4) : [];

  return (
    <header
      {...renderAttr}
      className="sc-header sc-header-wrap"
      data-bg={background}
      data-spacing={spacing}
    >
      <div
        className="sc-container sc-header-inner"
        data-variant={block.variant}
      >
        {siteName ? (
          <div className="sc-h4" style={{ fontWeight: 700 }}>
            {siteName}
          </div>
        ) : null}

        <nav className="sc-nav" aria-label="Site navigation">
          {visiblePages.map((name) => (
            <button
              key={name}
              type="button"
              className="sc-nav-link sc-small"
              data-active={name === context.activePageName ? 'true' : 'false'}
              onClick={() => {
                if (context.preview) context.onNavigatePage?.(name);
              }}
            >
              {name}
            </button>
          ))}

          {overflowPages.length > 0 ? (
            <div ref={moreRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="sc-nav-link sc-small"
                aria-expanded={moreOpen}
                onClick={() => {
                  if (context.preview) setMoreOpen((v) => !v);
                }}
              >
                More
              </button>
              {context.preview && moreOpen ? (
                <div
                  className="sc-card"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    minWidth: 140,
                    padding: 8,
                    zIndex: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  {overflowPages.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="sc-nav-link sc-small"
                      style={{ textAlign: 'left' }}
                      onClick={() => {
                        setMoreOpen(false);
                        context.onNavigatePage?.(name);
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </nav>

        {hasCartPage ? (
          <button
            type="button"
            aria-label="Shopping cart"
            className="sc-nav-link sc-small"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            onClick={() => {
              if (context.preview) context.onNavigatePage?.('Cart');
            }}
          >
            <ShoppingCart size={16} aria-hidden="true" />
          </button>
        ) : null}

        {block.variant === 'withButton' && ctaLabel ? (
          <button type="button" className="sc-btn sc-btn-primary">
            {ctaLabel}
          </button>
        ) : null}
      </div>
    </header>
  );
});
