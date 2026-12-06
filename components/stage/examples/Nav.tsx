'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import type { OptionPreview } from '@/lib/schemas';
import type { PreviewProps } from './types';
import { Picture } from './PreviewVisuals';

function numberProp(props: OptionPreview['props'], key: string, fallback: number): number {
  const value = props[key];
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(1, Math.min(12, value)) : fallback;
}

function stringProp(props: OptionPreview['props'], key: string, fallback: string): string {
  const value = props[key];
  return typeof value === 'string' ? value : fallback;
}

export function Nav({ props, brandWords, compact, optionId, forCamera }: PreviewProps) {
  const instanceId = useId();
  const variant = stringProp(props, 'variant', 'simple');
  const itemCount = numberProp(props, 'items', 5);
  const subItemCount = numberProp(props, 'subItems', 4);
  const columnCount = numberProp(props, 'columns', 3);
  const hasSearch = props.search === true;
  const dropdownOn = stringProp(props, 'dropdownOn', 'Services');
  const names = useMemo(() => {
    const supplied = brandWords?.pageNames?.filter((name) => name.trim()).slice(0, itemCount) ?? [];
    return Array.from({ length: itemCount }, (_, index) => supplied[index] ?? (variant === 'dropdown' && index === 1 ? dropdownOn : `Example ${index + 1}`));
  }, [brandWords?.pageNames, dropdownOn, itemCount, variant]);
  const [mobileSwitch, setMobileSwitch] = useState(false);
  const [containerWidth, setContainerWidth] = useState(compact ? 560 : 900);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [interacted, setInteracted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const dropdownButtonRef = useRef<HTMLButtonElement>(null);
  const dropdownFirstLinkRef = useRef<HTMLAnchorElement>(null);
  const megaButtonRef = useRef<HTMLAnchorElement>(null);
  const megaMobileButtonRef = useRef<HTMLButtonElement>(null);
  const mobile = mobileSwitch || containerWidth < 520;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setDropdownOpen(false);
        setMegaOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutside);
    return () => document.removeEventListener('pointerdown', closeOnOutside);
  }, []);

  const inertLink = (name: string, className = '') => (
    <a
      key={name}
      href="#example"
      data-nav-item="true"
      className={`${className} ${activeName === name ? 'border-b-2 border-[#333333]' : 'border-b-2 border-transparent'} focus-visible:outline-2 focus-visible:outline-[#333333]`}
      onClick={(event) => {
        event.preventDefault();
        setActiveName(name);
        setInteracted(true);
      }}
      aria-current={activeName === name ? 'page' : undefined}
    >
      {name}
    </a>
  );

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      if (dropdownOpen || megaOpen || mobileOpen) {
        event.preventDefault();
        event.stopPropagation();
        if (dropdownOpen) {
          setDropdownOpen(false);
          dropdownButtonRef.current?.focus();
        } else if (megaOpen) {
          setMegaOpen(false);
          (mobile ? megaMobileButtonRef.current : megaButtonRef.current)?.focus();
        } else {
          setMobileOpen(false);
          menuButtonRef.current?.focus();
        }
      }
    }
    if (event.key === 'ArrowDown' && dropdownOpen) {
      event.preventDefault();
      dropdownFirstLinkRef.current?.focus();
    }
  }

  function toggleDropdown() {
    setDropdownOpen((open) => !open);
    setInteracted(true);
  }

  const isDropdown = variant === 'dropdown';
  const isMega = variant === 'mega';
  const dropdownLinks = (dropdownOpen && (
    <div
      id={`${instanceId}-nav-dropdown-links`}
      className={`rounded-lg border border-neutral-300 bg-white p-1 shadow-md ${mobile ? 'mt-1' : 'absolute left-0 top-full z-10 min-w-36'}`}
      aria-label={`${dropdownOn} example links`}
    >
      {Array.from({ length: subItemCount }, (_, index) => (
        <a
          key={index}
          ref={index === 0 ? dropdownFirstLinkRef : undefined}
          href="#example"
          onClick={(event) => {
            event.preventDefault();
            setActiveName(`Subpage ${index + 1}`);
            setInteracted(true);
            setDropdownOpen(false);
            if (mobile) {
              setMobileOpen(false);
              menuButtonRef.current?.focus();
            } else {
              dropdownButtonRef.current?.focus();
            }
          }}
          className="block rounded px-3 py-2 text-xs text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-[#333333]"
        >Example subpage {index + 1}</a>
      ))}
    </div>
  ));
  const menuClasses = mobile
    ? 'flex flex-col items-stretch gap-1 border-t border-neutral-300 pt-2'
    : 'flex flex-wrap items-center justify-end gap-3';

  return (
    <div ref={rootRef} className="space-y-2">
      {!forCamera && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-neutral-700">Preview width</span>
          <div className="flex gap-1" role="group" aria-label="Preview width">
            {(['Desktop', 'Mobile'] as const).map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={label === 'Mobile' ? mobileSwitch : !mobileSwitch}
                onClick={() => {
                  setMobileSwitch(label === 'Mobile');
                  setMobileOpen(false);
                  setDropdownOpen(false);
                  setMegaOpen(false);
                  setInteracted(true);
                }}
                className={`border px-2 py-1 focus-visible:outline-2 focus-visible:outline-[#333333] ${mobileSwitch === (label === 'Mobile') ? 'border-[#333333] bg-[#e5e5e5]' : 'border-neutral-300 bg-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div
        ref={containerRef}
        className="@container/nav-example relative max-w-full rounded-xl border border-neutral-300 bg-[#f5f5f5] p-3 shadow-sm"
        style={{ width: mobileSwitch ? '390px' : '100%' }}
        onKeyDown={handleKeyDown}
        onFocusCapture={() => setInteracted(true)}
      >
        <header className="flex min-h-12 items-center justify-between gap-3">
          <span className="shrink-0 border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700">{brandWords?.siteName ?? 'Example'}</span>
          {!mobile ? (
            <nav aria-label={optionId ? `Option ${optionId} example navigation` : 'Example navigation'} className={menuClasses}>
              {names.map((name, index) => {
                if (isDropdown && name === dropdownOn) {
                  return (
                    <div key={name} className="relative">
                      <button
                        ref={dropdownButtonRef}
                        type="button"
                        data-nav-item="true"
                        aria-expanded={dropdownOpen}
                        aria-controls={`${instanceId}-nav-dropdown-links`}
                        onClick={toggleDropdown}
                        className="inline-flex items-center gap-1 border-b-2 border-transparent px-1 py-2 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]"
                      >
                        {name}<ChevronDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {dropdownLinks}
                    </div>
                  );
                }
                if (isMega && index === 0) {
                  return (
                    <a
                      key={name}
                      ref={megaButtonRef}
                      href="#example"
                      data-nav-item="true"
                      aria-expanded={megaOpen}
                      aria-controls={`${instanceId}-nav-mega-panel`}
                      onClick={(event) => { event.preventDefault(); setMegaOpen((open) => !open); setInteracted(true); }}
                      className="border-b-2 border-transparent px-1 py-2 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]"
                    >{name}</a>
                  );
                }
                return inertLink(name, 'px-1 py-2 text-xs text-neutral-900');
              })}
            </nav>
          ) : (
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={mobileOpen ? 'Close navigation links' : 'Open navigation links'}
              aria-expanded={mobileOpen}
              aria-controls={`${instanceId}-nav-mobile-links`}
              onClick={() => { setMobileOpen((open) => !open); setDropdownOpen(false); setMegaOpen(false); setInteracted(true); }}
              className="border border-neutral-400 bg-white p-2 text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]"
            >
              {mobileOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          )}
        </header>

        {mobile && mobileOpen && (
          <nav id={`${instanceId}-nav-mobile-links`} aria-label={optionId ? `Option ${optionId} example mobile navigation` : 'Example mobile navigation'} className={menuClasses}>
            {names.map((name, index) => {
              if (isDropdown && name === dropdownOn) return (
                <div key={name}>
                  <button ref={dropdownButtonRef} type="button" data-nav-item="true" aria-expanded={dropdownOpen} aria-controls={`${instanceId}-nav-dropdown-links`} onClick={toggleDropdown} className="flex w-full items-center justify-between px-2 py-2 text-left text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]">
                    {name}<ChevronDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                  {dropdownLinks}
                </div>
              );
              if (isMega && index === 0) return (
                <button key={name} ref={megaMobileButtonRef} type="button" data-nav-item="true" aria-expanded={megaOpen} aria-controls={`${instanceId}-nav-mega-panel`} onClick={() => { setMegaOpen((open) => !open); setInteracted(true); }} className="px-2 py-2 text-left text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]">{name}</button>
              );
              return inertLink(name, 'px-2 py-2 text-xs text-neutral-900');
            })}
          </nav>
        )}

        {isMega && megaOpen && (!mobile || mobileOpen) && (
          <section id={`${instanceId}-nav-mega-panel`} aria-label="Example mega menu panel" className="mt-2 rounded-lg border border-neutral-300 bg-white p-3">
            {hasSearch && (
              <label className="mb-3 flex items-center gap-2 border border-neutral-300 px-2 py-1">
                <Search className="h-4 w-4 text-neutral-700" aria-hidden="true" />
                <span className="sr-only">Search example links</span>
                <input type="search" value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Search example links" className="min-w-0 flex-1 text-xs text-neutral-900 outline-none" />
              </label>
            )}
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mobile ? 1 : columnCount}, minmax(0, 1fr))` }}>
              {names.filter((name) => name.toLowerCase().includes(searchValue.trim().toLowerCase())).map((name) => inertLink(name, 'px-1 py-2 text-xs text-neutral-900'))}
            </div>
          </section>
        )}

        <div className="mt-3 grid min-h-40 grid-cols-2 items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-xs text-neutral-700">
          <div><p className="mb-2 text-lg font-semibold text-neutral-900">Explore the website.</p><span>{activeName ? `Active example link: ${activeName}` : 'Example content area'}</span></div><Picture className="h-24" />
        </div>
        {!interacted && <p className="mt-2 text-[11px] text-neutral-700">Try clicking a link or menu control.</p>}
      </div>
      <p className="text-xs text-neutral-700">Example of this option. Look and style are decided separately.</p>
    </div>
  );
}
