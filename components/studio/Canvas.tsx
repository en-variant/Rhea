'use client';

import { Fragment, useCallback, useEffect, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP, getMaxPerPage } from '@/lib/studio/blocks';
import type { Block, BlockType, Page, Socket } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { BlockRenderer } from './blocks/BlockRenderer';
import { CanvasRoot } from './CanvasRoot';
import { DeviceFrame, type DeviceMode } from './DeviceFrame';
import { SocketBlock } from './SocketBlock';

const EMPTY_PAGES: never[] = [];
const EMPTY_SOCKETS: Socket[] = [];

function getGapDropInvalidReason(
  page: Page,
  type: BlockType,
  insertIndex: number,
): string | null {
  if (page.blocks.length >= 24) {
    return 'Page limit of 20 pieces reached';
  }
  const count = page.blocks.filter((b) => b.type === type).length;
  const max = getMaxPerPage(type);
  if (count >= max) {
    return max === 1
      ? `Only one ${type} per page`
      : `Maximum of ${max} ${type} per page`;
  }
  if (type === 'header' && insertIndex !== 0) {
    return 'Header must stay first';
  }
  if (type === 'footer' && insertIndex !== page.blocks.length) {
    return 'Footer must stay last';
  }
  if (
    type !== 'header' &&
    insertIndex === 0 &&
    page.blocks[0]?.type === 'header'
  ) {
    return 'Header must stay first';
  }
  if (
    type !== 'footer' &&
    insertIndex === page.blocks.length &&
    page.blocks[page.blocks.length - 1]?.type === 'footer'
  ) {
    return 'Footer must stay last';
  }
  return null;
}

interface CanvasProps {
  device: DeviceMode;
  preview: boolean;
  draggingType?: BlockType | null;
  onDragEndType?: () => void;
  onRequestAddPiece?: () => void;
  onBlockSelected?: (blockId: string) => void;
  onDeleteBlock?: (pageId: string, blockId: string, label: string) => void;
  onAnnounce?: (msg: string) => void;
}

export function Canvas({
  device,
  preview,
  draggingType,
  onDragEndType,
  onRequestAddPiece,
  onBlockSelected,
  onDeleteBlock,
  onAnnounce,
}: CanvasProps) {
  const pages = useDesignStore((s) => s.doc?.pages ?? EMPTY_PAGES);
  const activePageId = useDesignStore((s) => s.doc?.activePageId ?? '');
  const sockets = useDesignStore((s) => s.doc?.sockets ?? EMPTY_SOCKETS);
  const selectedBlockId = useDesignStore((s) => s.selectedBlockId);
  const selectBlock = useDesignStore((s) => s.selectBlock);
  const setActivePage = useDesignStore((s) => s.setActivePage);
  const addBlock = useDesignStore((s) => s.addBlock);
  const moveBlock = useDesignStore((s) => s.moveBlock);
  const fillSocket = useDesignStore((s) => s.fillSocket);
  const skipSocket = useDesignStore((s) => s.skipSocket);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) ?? pages[0],
    [pages, activePageId],
  );

  const pageNames = useMemo(() => pages.map((p) => p.name), [pages]);

  const onNavigatePage = useCallback(
    (name: string) => {
      const target = pages.find((p) => p.name === name);
      if (target) {
        setActivePage(target.id);
      }
    },
    [pages, setActivePage],
  );

  const blockContext = useMemo(
    () => ({
      pageNames,
      activePageName: activePage?.name ?? '',
      preview,
      onNavigatePage,
    }),
    [pageNames, activePage?.name, preview, onNavigatePage],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        selectBlock(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectBlock]);

  const pageSockets = useMemo(
    () => (activePage ? sockets.filter((s) => s.pageId === activePage.id) : []),
    [sockets, activePage],
  );

  const handleFillSocket = useCallback(
    (socketId: string, blockType: BlockType) => {
      fillSocket(socketId, blockType);
    },
    [fillSocket],
  );

  const handleSkipSocket = useCallback(
    (socketId: string) => {
      skipSocket(socketId);
    },
    [skipSocket],
  );

  if (!activePage) {
    return null;
  }

  const unanchoredSockets = pageSockets.filter(
    (s) =>
      !s.afterBlockId ||
      !activePage.blocks.some((b) => b.id === s.afterBlockId),
  );

  return (
    <div className="flex flex-col items-center gap-4 px-4 py-6">
      <DeviceFrame device={device}>
        <CanvasRoot pageName={activePage.name} editMode={!preview}>
          {activePage.blocks.length === 0 ? (
            <div className="p-8">
              <div className="rounded-xl border-2 border-dashed border-forest/30 p-10 text-center">
                <p className="text-sm font-medium text-forestDeep">
                  This page has no pieces yet.
                </p>
                <div className="mt-4 flex justify-center">
                  <Button
                    variant="secondary"
                    onClick={onRequestAddPiece}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add piece
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {activePage.blocks.map((block: Block, index: number) => {
                const isSelected = !preview && selectedBlockId === block.id;
                const label = BLOCK_CATALOG_MAP[block.type]?.label ?? block.type;
                const trailingSockets = pageSockets.filter(
                  (s) => s.afterBlockId === block.id,
                );
                const gapInvalidReason =
                  !preview && draggingType
                    ? getGapDropInvalidReason(activePage, draggingType, index + 1)
                    : null;

                return (
                  <Fragment key={block.id}>
                    <div
                      className="sc-block-wrap"
                      data-block-id={block.id}
                      data-block-type={block.type}
                      data-selected={isSelected ? 'true' : 'false'}
                      aria-current={isSelected ? 'true' : undefined}
                      aria-label={`${label} piece`}
                      tabIndex={preview ? -1 : 0}
                      onClick={(e) => {
                        if (preview) return;
                        e.stopPropagation();
                        selectBlock(block.id);
                        onBlockSelected?.(block.id);
                      }}
                      onKeyDown={(e) => {
                        if (preview) return;
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          selectBlock(block.id);
                          onBlockSelected?.(block.id);
                          return;
                        }
                        if (e.key === 'ArrowUp' && e.altKey) {
                          e.preventDefault();
                          const res = moveBlock(activePage.id, block.id, 'up');
                          if (res.ok) {
                            const updated = useDesignStore
                              .getState()
                              .doc?.pages.find((p) => p.id === activePage.id);
                            const pos =
                              (updated?.blocks.findIndex((b) => b.id === block.id) ??
                                0) + 1;
                            const total =
                              updated?.blocks.length ?? activePage.blocks.length;
                            onAnnounce?.(
                              `${label} moved up. Position ${pos} of ${total}.`,
                            );
                          }
                          return;
                        }
                        if (e.key === 'ArrowDown' && e.altKey) {
                          e.preventDefault();
                          const res = moveBlock(activePage.id, block.id, 'down');
                          if (res.ok) {
                            const updated = useDesignStore
                              .getState()
                              .doc?.pages.find((p) => p.id === activePage.id);
                            const pos =
                              (updated?.blocks.findIndex((b) => b.id === block.id) ??
                                0) + 1;
                            const total =
                              updated?.blocks.length ?? activePage.blocks.length;
                            onAnnounce?.(
                              `${label} moved down. Position ${pos} of ${total}.`,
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
                            onBlockSelected?.(target.id);
                            const el = document.querySelector<HTMLElement>(
                              `[data-block-id="${target.id}"]`,
                            );
                            el?.focus();
                          }
                          return;
                        }
                        if (e.key === 'Delete') {
                          e.preventDefault();
                          onDeleteBlock?.(activePage.id, block.id, label);
                          return;
                        }
                        if (e.key.toLowerCase() === 'a' && !e.metaKey && !e.ctrlKey) {
                          e.preventDefault();
                          const addBtn = document.querySelector<HTMLButtonElement>(
                            '[data-shelf-add]:not([disabled])',
                          );
                          addBtn?.focus();
                        }
                      }}
                    >
                      {isSelected ? (
                        <span className="sc-block-chip">{label}</span>
                      ) : null}
                      <div className="sc-block-inner">
                        <BlockRenderer block={block} context={blockContext} />
                      </div>
                    </div>

                    {!preview && draggingType ? (
                      <div
                        data-drop-gap={block.id}
                        onDragOver={(e) => {
                          if (!gapInvalidReason) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'copy';
                          }
                        }}
                        onDrop={(e) => {
                          if (gapInvalidReason) return;
                          e.preventDefault();
                          const dropped =
                            (e.dataTransfer.getData('application/x-rhea-block') as BlockType) ||
                            draggingType;
                          const res = addBlock(activePage.id, dropped, block.id);
                          if (res.ok) {
                            const addedLabel = BLOCK_CATALOG_MAP[dropped]?.label ?? dropped;
                            onAnnounce?.(`${addedLabel} added.`);
                            onBlockSelected?.(res.data.id);
                          }
                          onDragEndType?.();
                        }}
                        className={`mx-4 my-1.5 rounded-lg border-2 border-dotted px-3 py-2 text-center text-xs ${
                          gapInvalidReason
                            ? 'border-[#B8432F]/40 text-[#B8432F]'
                            : 'border-forest bg-forest/5 text-forest font-medium'
                        }`}
                      >
                        {gapInvalidReason ?? 'Drop piece here'}
                      </div>
                    ) : null}

                    {!preview
                      ? trailingSockets.map((socket) => (
                          <SocketBlock
                            key={socket.id}
                            socket={socket}
                            draggingType={draggingType}
                            onFill={handleFillSocket}
                            onSkip={handleSkipSocket}
                            onDragEnd={onDragEndType}
                          />
                        ))
                      : null}
                  </Fragment>
                );
              })}

              {!preview
                ? unanchoredSockets.map((socket) => (
                    <SocketBlock
                      key={socket.id}
                      socket={socket}
                      draggingType={draggingType}
                      onFill={handleFillSocket}
                      onSkip={handleSkipSocket}
                      onDragEnd={onDragEndType}
                    />
                  ))
                : null}
            </div>
          )}
        </CanvasRoot>
      </DeviceFrame>

      <div className="text-center text-xs text-forestDeep/75 space-y-1">
        <p>Design reference made by the client. Your freelancer builds the final site.</p>
        <p>Example text. Edit it in the panel.</p>
      </div>
    </div>
  );
}
