'use client';

import dynamic from 'next/dynamic';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  MoreVertical,
  Plus,
  Puzzle,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/AuthPrimitives';
import { KineticActionButton } from './KineticAction';
import {
  COACH_MESSAGES,
  EMPTY_COPY,
  FRIENDLY_BLOCKS,
  STEP_PRIMARY_LABELS,
} from '@/lib/studio/copy';
import type { BlockType, Page } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { BlockRenderer } from './blocks/BlockRenderer';
import { AddSectionButton } from './AddSectionButton';
import { CanvasRoot } from './CanvasRoot';
import { DeviceFrame, type DeviceMode } from './DeviceFrame';
import { PreviewToolbarButtons } from './PreviewToolbarButtons';
import { useDismissOnOutside } from './useDismissOnOutside';
import { NextStepMorphButton } from '@/components/NextStepMorphButton';

const LazySectionCard = dynamic(
  () => import('./SectionCard').then((m) => m.SectionCard),
  { ssr: false },
);

const LazySectionPicker = dynamic(
  () => import('./SectionPicker').then((m) => m.SectionPicker),
  { ssr: false },
);

const LazyAddPagePicker = dynamic(
  () => import('./AddPagePicker').then((m) => m.AddPagePicker),
  { ssr: false },
);

interface StepPagesProps {
  device: DeviceMode;
  photosEnabled?: boolean;
  onDeleteWithToast: (pageId: string, blockId: string, friendlyName: string) => void;
}

export function StepPages({ device, photosEnabled = false, onDeleteWithToast }: StepPagesProps) {
  const doc = useDesignStore((s) => s.doc);
  const selectedBlockId = useDesignStore((s) => s.selectedBlockId);
  const trying = useDesignStore((s) => s.ui.trying);
  const openSectionId = useDesignStore((s) => s.ui.openSectionId);
  const pickerOpen = useDesignStore((s) => s.ui.pickerOpen);
  const pickerAfterBlockId = useDesignStore((s) => s.ui.pickerAfterBlockId);
  const fullscreen = useDesignStore((s) => s.ui.fullscreen);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const advancedOpen = useDesignStore((s) => s.ui.advancedOpen);
  const storageTooLarge = useDesignStore((s) => s.storageTooLarge);

  const setActivePage = useDesignStore((s) => s.setActivePage);
  const renamePage = useDesignStore((s) => s.renamePage);
  const deletePage = useDesignStore((s) => s.deletePage);
  const selectBlock = useDesignStore((s) => s.selectBlock);
  const setTrying = useDesignStore((s) => s.setTrying);
  const setOpenSectionId = useDesignStore((s) => s.setOpenSectionId);
  const setPickerOpen = useDesignStore((s) => s.setPickerOpen);
  const setFullscreen = useDesignStore((s) => s.setFullscreen);
  const setAdvancedOpen = useDesignStore((s) => s.setAdvancedOpen);
  const setPhotoPickerSlotId = useDesignStore((s) => s.setPhotoPickerSlotId);
  const setStep = useDesignStore((s) => s.setStep);
  const addBlock = useDesignStore((s) => s.addBlock);
  const moveBlock = useDesignStore((s) => s.moveBlock);
  const fillSocket = useDesignStore((s) => s.fillSocket);
  const skipSocket = useDesignStore((s) => s.skipSocket);
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [confirmRemovePage, setConfirmRemovePage] = useState(false);
  const [pagePickerOpen, setPagePickerOpen] = useState(false);
  const [sectionsDrawerOpen, setSectionsDrawerOpen] = useState(false);
  const pickerCloseTimerRef = useRef<number | null>(null);
  const pageMenuRef = useRef<HTMLDivElement | null>(null);
  const fullscreenBtnRef = useRef<HTMLButtonElement | null>(null);
  useDismissOnOutside(pageMenuRef, pageMenuOpen, () => setPageMenuOpen(false));

  const closePicker = useCallback(() => {
    if (pickerCloseTimerRef.current !== null) {
      window.clearTimeout(pickerCloseTimerRef.current);
      pickerCloseTimerRef.current = null;
    }
    setPickerOpen(false);
  }, [setPickerOpen]);

  useEffect(() => () => {
    if (pickerCloseTimerRef.current !== null) {
      window.clearTimeout(pickerCloseTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setFullscreen(true);
    }
  }, [setFullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openSectionId) return;
      if (pickerOpen) {
        closePicker();
        return;
      }
      if (pagePickerOpen) {
        setPagePickerOpen(false);
        return;
      }
      if (advancedOpen) {
        setAdvancedOpen(false);
        return;
      }
      if (sectionsDrawerOpen) {
        setSectionsDrawerOpen(false);
        return;
      }
      e.preventDefault();
      setFullscreen(false);
      requestAnimationFrame(() => {
        fullscreenBtnRef.current?.focus();
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    fullscreen,
    openSectionId,
    pickerOpen,
    pagePickerOpen,
    advancedOpen,
    sectionsDrawerOpen,
    closePicker,
    setAdvancedOpen,
    setFullscreen,
  ]);

  const activePage: Page | undefined = useMemo(
    () => doc?.pages.find((p) => p.id === doc.activePageId) ?? doc?.pages[0],
    [doc],
  );
  const pageNames = useMemo(() => doc?.pages.map((p) => p.name) ?? [], [doc]);

  const onNavigatePage = useCallback(
    (name: string) => {
      const target = doc?.pages.find((p) => p.name === name);
      if (target) setActivePage(target.id);
    },
    [doc?.pages, setActivePage],
  );

  const blockContext = useMemo(
    () => ({
      pageNames,
      activePageName: activePage?.name ?? '',
      preview: trying,
      onNavigatePage,
      photos: doc?.photos,
      photosEnabled,
      onPickPhoto: (slotId: string) => setPhotoPickerSlotId(slotId),
    }),
    [pageNames, activePage?.name, trying, onNavigatePage, doc?.photos, photosEnabled, setPhotoPickerSlotId],
  );

  if (!doc || !activePage) return null;

  const openSectionBlock = openSectionId
    ? activePage.blocks.find((b) => b.id === openSectionId) ?? null
    : null;
  const pageSockets = doc.sockets.filter((s) => s.pageId === activePage.id);
  const atPageLimit = doc.pages.length >= 12;

  const openSection = (blockId: string) => {
    selectBlock(blockId);
    setOpenSectionId(blockId);
  };

  const closeSectionCard = () => {
    const returnId = openSectionId;
    setOpenSectionId(null);
    if (returnId) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(
          `[data-block-id="${returnId}"]`,
        );
        el?.focus();
      });
    }
  };

  const handlePickSection = (type: BlockType): boolean => {
    const res = addBlock(activePage.id, type, pickerAfterBlockId);
    if (!res.ok) {
      closePicker();
      return false;
    }
    const friendly = FRIENDLY_BLOCKS[type].name;
    setCoachMessage(COACH_MESSAGES.sectionAdded(friendly));
    if (pickerCloseTimerRef.current !== null) {
      window.clearTimeout(pickerCloseTimerRef.current);
    }
    pickerCloseTimerRef.current = window.setTimeout(() => {
      pickerCloseTimerRef.current = null;
      setPickerOpen(false);
      setOpenSectionId(res.data.id);
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(
          `[data-block-id="${res.data.id}"]`,
        );
        el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      });
    }, 900);
    return true;
  };

  return (
    <motion.div
      layout
      transition={{
        duration: prefersReducedMotion ? 0 : 0.32,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`flex min-h-0 flex-1 flex-col bg-creamSoft/30 ${
        fullscreen
          ? 'fixed inset-x-3 top-24 bottom-3 z-40 overflow-hidden rounded-xl border border-forest/15 shadow-xl sm:top-16 lg:top-14'
          : ''
      }`}
    >
      {/* Page tabs + Try it */}
      <div
        data-tour="pages-tab"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/15 bg-cream px-4 py-1.5"
      >
        <div data-tour="page-list" className="flex flex-wrap items-center gap-1">
          {doc.pages.map((page) => {
            const isActive = page.id === activePage.id;
            const isRenaming = renamingId === page.id;

            return (
              <div key={page.id} className="relative flex items-center gap-1">
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renamePage(page.id, renameDraft);
                      setRenamingId(null);
                    }}
                  >
                    <input
                      aria-label="Page name"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => {
                        renamePage(page.id, renameDraft);
                        setRenamingId(null);
                      }}
                      className="h-9 w-28 rounded-lg border border-forest/30 bg-white px-2 text-xs"
                      autoFocus
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActivePage(page.id)}
                    className={`min-h-10 border-b-2 px-2.5 text-xs font-semibold cursor-pointer ${
                      isActive
                        ? 'border-forest text-forestDeep'
                        : 'border-transparent text-forestDeep/70 hover:text-forestDeep'
                    }`}
                  >
                    {page.name}
                  </button>
                )}

                {isActive && !isRenaming ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setRenameDraft(page.name);
                        setRenamingId(page.id);
                      }}
                      className="px-1.5 text-[11px] font-medium text-forest underline underline-offset-2 cursor-pointer"
                    >
                      Rename
                    </button>
                    <div ref={pageMenuRef} className="relative">
                    <button
                      type="button"
                      aria-label={`More options for ${page.name}`}
                      onClick={() => setPageMenuOpen((v) => !v)}
                      className="inline-flex min-h-9 min-w-8 items-center justify-center rounded-lg hover:bg-forest/5 cursor-pointer"
                    >
                      <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {pageMenuOpen ? (
                      <>
                        <div
                          aria-hidden="true"
                          className="fixed inset-0 z-20"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPageMenuOpen(false);
                          }}
                        />
                        <div
                          role="menu"
                          className="absolute left-0 top-10 z-30 w-40 rounded-xl border border-forest/15 bg-cream p-1 shadow-md"
                        >
                        <button
                          type="button"
                          role="menuitem"
                          disabled={doc.pages.length <= 1}
                          className="w-full min-h-10 rounded-lg px-3 text-left text-xs font-medium text-[#B8432F] hover:bg-creamSoft disabled:opacity-40 cursor-pointer"
                          onClick={() => {
                            setPageMenuOpen(false);
                            setConfirmRemovePage(true);
                          }}
                        >
                          Remove page
                        </button>
                      </div>
                      </>
                    ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            );
          })}

          <Button
            variant="ghost"
            disabled={atPageLimit}
            className="min-h-10! px-2.5! py-1! text-xs!"
            onClick={() => setPagePickerOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {atPageLimit ? 'Page limit reached' : 'Add page'}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {fullscreen ? (
            <Button
              variant="secondary"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={() => setSectionsDrawerOpen((v) => !v)}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sections</span>
            </Button>
          ) : null}

          <PreviewToolbarButtons
            isFullScreen={fullscreen}
            onToggleFullScreen={() => setFullscreen(!fullscreen)}
            fullScreenButtonRef={fullscreenBtnRef}
            isTryMode={trying}
            onToggleTryMode={() => setTrying(!trying)}
            onGoToWebsite={() => setTrying(true)}
          />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {trying ? (
          <motion.div
            key="try-mode-prompt"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="shrink-0 border-b border-forest/15 bg-forestDeep px-4 py-2 text-center text-xs font-medium text-cream"
          >
            {EMPTY_COPY.tryingBanner}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-h-0 flex-1 flex-col overflow-visible lg:flex-row lg:overflow-hidden">
        {fullscreen && sectionsDrawerOpen ? (
          <aside
            aria-label="Sections drawer"
            className="w-64 shrink-0 overflow-y-auto border-r border-forest/15 bg-cream p-3 space-y-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-forestDeep">
                Sections
              </h2>
              <button
                type="button"
                aria-label="Close sections"
                onClick={() => setSectionsDrawerOpen(false)}
                className="rounded p-1 text-forestDeep/70 hover:bg-creamSoft cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-1.5">
              {activePage.blocks.map((blk, idx) => {
                const f = FRIENDLY_BLOCKS[blk.type];
                const isEdge = blk.type === 'header' || blk.type === 'footer';
                return (
                  <li
                    key={blk.id}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-xs ${
                      blk.id === selectedBlockId
                        ? 'border-forest bg-creamSoft/70'
                        : 'border-forest/15 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openSection(blk.id)}
                      className="min-w-0 flex-1 truncate text-left font-medium text-forestDeep cursor-pointer"
                    >
                      {f.name}
                    </button>
                    {!isEdge ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Move ${f.name} up`}
                          disabled={idx <= 1}
                          onClick={() => moveBlock(activePage.id, blk.id, 'up')}
                          className="rounded p-1 text-forestDeep/80 hover:bg-creamSoft disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${f.name} down`}
                          disabled={idx >= activePage.blocks.length - 2}
                          onClick={() => moveBlock(activePage.id, blk.id, 'down')}
                          className="rounded p-1 text-forestDeep/80 hover:bg-creamSoft disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </aside>
        ) : null}

        {/* Full-width canvas */}
        <div
          className={`stable-scroll-canvas min-h-0 flex-1 px-4 py-6 ${
            fullscreen
              ? 'overflow-y-auto'
              : 'overflow-y-visible lg:overflow-y-auto'
          }`}
        >
        <DeviceFrame device={device}>
          <CanvasRoot pageName={activePage.name} editMode={!trying}>
            {activePage.blocks.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-forestDeep">
                  {EMPTY_COPY.noSections}
                </p>
                <AddSectionButton
                  label={EMPTY_COPY.addSection}
                  containerClassName="mt-4 py-0"
                  onAddSection={() => setPickerOpen(true, null)}
                />
              </div>
            ) : (
              <div>
                {activePage.blocks.map((block, index) => {
                  const isSelected = !trying && selectedBlockId === block.id;
                  const friendly = FRIENDLY_BLOCKS[block.type];
                  const isFooter = block.type === 'footer';
                  const trailingSockets = pageSockets.filter(
                    (s) => s.afterBlockId === block.id,
                  );

                  return (
                    <Fragment key={block.id}>
                      <div
                        className="group sc-block-wrap relative"
                        data-block-id={block.id}
                        data-block-type={block.type}
                        data-selected={isSelected ? 'true' : 'false'}
                        data-tour={index === 1 ? 'section-selected' : undefined}
                        data-tour-target={index === 1 ? 'section' : undefined}
                        aria-current={isSelected ? 'true' : undefined}
                        aria-label={`${friendly.name} section`}
                        tabIndex={trying ? -1 : 0}
                        onClick={(e) => {
                          if (trying) return;
                          e.stopPropagation();
                          openSection(block.id);
                        }}
                        onKeyDown={(e) => {
                          if (trying) return;
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            openSection(block.id);
                            return;
                          }
                          if (e.key === 'ArrowUp' && e.altKey) {
                            e.preventDefault();
                            const res = moveBlock(activePage.id, block.id, 'up');
                            if (res.ok) {
                              setCoachMessage(
                                COACH_MESSAGES.sectionMoved(
                                  friendly.name,
                                  'up',
                                  index,
                                  activePage.blocks.length,
                                ),
                              );
                            }
                            return;
                          }
                          if (e.key === 'ArrowDown' && e.altKey) {
                            e.preventDefault();
                            const res = moveBlock(activePage.id, block.id, 'down');
                            if (res.ok) {
                              setCoachMessage(
                                COACH_MESSAGES.sectionMoved(
                                  friendly.name,
                                  'down',
                                  index + 2,
                                  activePage.blocks.length,
                                ),
                              );
                            }
                            return;
                          }
                          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                            e.preventDefault();
                            const nextIdx =
                              e.key === 'ArrowUp' ? index - 1 : index + 1;
                            const target = activePage.blocks[nextIdx];
                            if (target) {
                              selectBlock(target.id);
                              const el = document.querySelector<HTMLElement>(
                                `[data-block-id="${target.id}"]`,
                              );
                              el?.focus();
                            }
                            return;
                          }
                          if (e.key === 'Delete') {
                            e.preventDefault();
                            onDeleteWithToast(
                              activePage.id,
                              block.id,
                              friendly.name,
                            );
                          }
                        }}
                      >
                        {isSelected ? (
                          <span className="sc-block-chip">{friendly.name}</span>
                        ) : null}

                        {!trying && block.planLevel === 'suggested' ? (
                          <span className="absolute left-2 top-2 z-10 rounded-full bg-cream/95 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-forest ring-1 ring-forest/25">
                            Suggested
                          </span>
                        ) : null}

                        {!trying ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openSection(block.id);
                            }}
                            className="absolute right-2 top-2 z-10 rounded-full bg-forest px-2.5 py-1 text-[11px] font-medium text-cream opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 cursor-pointer"
                          >
                            Edit
                          </button>
                        ) : null}

                        <div className="sc-block-inner">
                          <BlockRenderer block={block} context={blockContext} />
                        </div>
                      </div>

                      {!trying
                        ? trailingSockets.map((sock) => {
                            const pieceName =
                              FRIENDLY_BLOCKS[sock.accepts[0]]?.name ??
                              sock.accepts[0];
                            const topicText = sock.label
                              .replace(/: not decided yet$/i, '')
                              .toLowerCase();
                            return (
                              <div
                                key={sock.id}
                                className="mx-4 my-3 rounded-2xl border-2 border-dashed border-forest/35 bg-cream p-4 text-xs text-forestDeep"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="flex items-center gap-2 font-medium">
                                    <Puzzle
                                      className="h-4 w-4 text-forest"
                                      aria-hidden="true"
                                    />
                                    {EMPTY_COPY.socketPrefix} {topicText}{' '}
                                    {EMPTY_COPY.socketSuffix}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="secondary"
                                      className="min-h-9! px-3! py-1! text-xs!"
                                      onClick={() =>
                                        fillSocket(sock.id, sock.accepts[0])
                                      }
                                    >
                                      Add {pieceName}
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      className="min-h-9! px-3! py-1! text-xs!"
                                      onClick={() => skipSocket(sock.id)}
                                    >
                                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                                      Skip for now
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        : null}

                      {/* Add-here line between sections (not after footer) */}
                      {!trying && !isFooter ? (
                        <div className="group/gap relative flex h-6 items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setPickerOpen(true, block.id)}
                            className="rounded-full border border-forest/25 bg-cream px-3 py-0.5 text-[11px] font-medium text-forestDeep opacity-0 transition-opacity hover:opacity-100 focus:opacity-100 group-hover/gap:opacity-100 [@media(hover:none)]:opacity-100 cursor-pointer"
                          >
                            {EMPTY_COPY.addSectionHere}
                          </button>
                        </div>
                      ) : null}
                    </Fragment>
                  );
                })}

                {!trying ? (
                  <AddSectionButton
                    label={EMPTY_COPY.addSection}
                    onAddSection={() => setPickerOpen(true, undefined)}
                  />
                ) : null}
              </div>
            )}
          </CanvasRoot>
        </DeviceFrame>

        </div>

        <div className="fixed bottom-5 right-6 z-50">
          <NextStepMorphButton
            onClick={() => setStep(3)}
            secondaryLabel={STEP_PRIMARY_LABELS[2].slice('Next'.length)}
          />
        </div>

        {openSectionBlock && !trying ? (
          <LazySectionCard
            page={activePage}
            block={openSectionBlock}
            gradientEnabled={doc.tokens.gradient.enabled}
            docked={fullscreen}
            fullscreen={fullscreen}
            onToggleFullscreen={() => setFullscreen(!fullscreen)}
            onClose={closeSectionCard}
            onDeleteWithToast={onDeleteWithToast}
          />
        ) : null}
      </div>

      {pickerOpen ? (
        <LazySectionPicker
          open={pickerOpen}
          page={activePage}
          storageTooLarge={storageTooLarge}
          onSelect={handlePickSection}
          onClose={closePicker}
        />
      ) : null}

      {confirmRemovePage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Remove page"
          className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-forest/15 bg-cream p-5 shadow-lg">
            <h3 className="font-display text-lg font-semibold">
              Remove {activePage.name}?
            </h3>
            <p className="mt-2 text-xs text-forestDeep/80">
              You can undo this right after removing.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="secondary"
                className="min-h-10! px-3! py-1.5! text-xs!"
                onClick={() => setConfirmRemovePage(false)}
              >
                Cancel
              </Button>
              <KineticActionButton
                kind="delete"
                label="Remove page"
                variant="danger"
                className="min-h-10! px-3! py-1.5! text-xs!"
                actionDelayMs={280}
                onClick={() => {
                  deletePage(activePage.id);
                  setConfirmRemovePage(false);
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
      {pagePickerOpen ? (
        <LazyAddPagePicker
          open={pagePickerOpen}
          pages={doc.pages}
          onClose={() => setPagePickerOpen(false)}
        />
      ) : null}
    </motion.div>
  );
}
