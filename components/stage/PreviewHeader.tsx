'use client';

import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, X } from 'lucide-react';

type ZoomOption = 30 | 45 | 60;
type ViewMode = 'preview' | 'site';

interface PreviewHeaderProps {
  title: string;
  titleRef: Ref<HTMLHeadingElement>;
  zoom: number;
  onZoomChange: (nextZoom: ZoomOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onClose: () => void;
}

const ZOOM_OPTIONS: ZoomOption[] = [30, 45, 60];

function SiteBlueprintIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105" fill="none" aria-hidden="true">
      <rect x="1.5" y="2.5" width="15" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M1.5 6H16.5" stroke="currentColor" strokeWidth="1.2" />
      <rect x="3.5" y="8" width="6.5" height="5.2" rx="1" fill="currentColor" fillOpacity={active ? 0.35 : 0} stroke="currentColor" strokeWidth="1.1" />
      <rect x="11.5" y="8" width="3" height="2.2" rx="0.6" fill="currentColor" fillOpacity={active ? 0.85 : 0.45} />
      <rect x="11.5" y="11.2" width="3" height="2" rx="0.6" fill="currentColor" fillOpacity={active ? 0.65 : 0.3} />
    </svg>
  );
}

export function PreviewHeader({
  title,
  titleRef,
  zoom,
  onZoomChange,
  viewMode,
  onViewModeChange,
  onClose,
}: PreviewHeaderProps) {
  const [animatedPct, setAnimatedPct] = useState(zoom);
  const rafRef = useRef<number | null>(null);
  const lastTitleRef = useRef(title);
  const reducedMotion = useReducedMotion() ?? false;

  const animatePercentage = useCallback((target: ZoomOption) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (reducedMotion) {
      setAnimatedPct(target);
      rafRef.current = null;
      return;
    }

    const duration = 420;
    const startTime = performance.now();
    setAnimatedPct(0);

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedPct(Math.round(eased * target));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setAnimatedPct(target);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [reducedMotion]);

  useEffect(() => {
    if (lastTitleRef.current === title) return;
    lastTitleRef.current = title;
    const selectedPreset = ZOOM_OPTIONS.find((option) => option === zoom);
    if (selectedPreset === undefined) return;
    const frameId = requestAnimationFrame(() => animatePercentage(selectedPreset));
    return () => cancelAnimationFrame(frameId);
  }, [animatePercentage, title, zoom]);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleZoomChange = (nextZoom: ZoomOption) => {
    animatePercentage(nextZoom);
    onZoomChange(nextZoom);
  };

  const modeButtonClass = (active: boolean) => `group relative inline-flex items-center gap-2 overflow-hidden rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#153022] ${
    active
      ? 'border-[#153022] text-white'
      : 'border-[#D8D3C6] bg-[#FAF6EC] text-[#3D5245] hover:border-[#153022]/40 hover:text-[#153022]'
  }`;

  return (
    <header className="sticky top-0 z-10 shrink-0 border-b border-[#1A3C2B]/10 bg-[#FAF6EC] px-4 pb-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={titleRef} id="option-stage-heading" tabIndex={-1} className="min-w-0 flex-1 truncate font-display text-lg font-semibold text-[#153022] focus-visible:outline-2 focus-visible:outline-[#153022]">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Preview percentage">
            {ZOOM_OPTIONS.map((option) => {
              const isActive = zoom === option;
              const displayValue = isActive ? animatedPct : option;
              const fillWidth = isActive ? `${(animatedPct / option) * 100}%` : '0%';
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleZoomChange(option)}
                  aria-pressed={isActive}
                  className={`relative min-w-[44px] overflow-hidden rounded-lg border px-2 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 ${
                    isActive
                      ? 'border-[#1A3C2B] bg-[#1A3C2B]/10 text-[#153022]'
                      : 'border-[#D8D3C6] bg-[#FAF6EC] text-[#3D5245] hover:border-[#1A3C2B]/40'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-[#1A3C2B]/15"
                      style={{ width: fillWidth }}
                    />
                  )}
                  <span className="relative z-10 inline-block min-w-[4ch]">{displayValue}%</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 h-0.5 bg-[#1A3C2B]"
                      style={{ width: fillWidth }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview stage"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1A3C2B]/25 bg-[#FAF6EC] text-[#153022] transition-colors hover:bg-[#EFE9DA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#153022]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2" role="tablist" aria-label="Preview panel">
        <button
          type="button"
          role="tab"
          id="preview-tab"
          aria-selected={viewMode === 'preview'}
          aria-controls="preview-panel"
          onClick={() => onViewModeChange('preview')}
          className={modeButtonClass(viewMode === 'preview')}
        >
          {viewMode === 'preview' && (
            <motion.span
              layoutId="preview-header-active-pill"
              aria-hidden="true"
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 36 }}
              className="absolute inset-0 rounded-full bg-[#153022]"
            />
          )}
          <Eye className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${viewMode === 'preview' ? 'scale-110' : 'group-hover:scale-110'}`} aria-hidden="true" />
          <span className="relative z-10">Preview</span>
        </button>
        <button
          type="button"
          role="tab"
          id="site-status-tab"
          aria-selected={viewMode === 'site'}
          aria-controls="site-status-panel"
          onClick={() => onViewModeChange('site')}
          className={modeButtonClass(viewMode === 'site')}
        >
          {viewMode === 'site' && (
            <motion.span
              layoutId="preview-header-active-pill"
              aria-hidden="true"
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 36 }}
              className="absolute inset-0 rounded-full bg-[#153022]"
            />
          )}
          <span className="relative z-10"><SiteBlueprintIcon active={viewMode === 'site'} /></span>
          <span className="relative z-10">Site so far</span>
        </button>
      </div>
    </header>
  );
}
