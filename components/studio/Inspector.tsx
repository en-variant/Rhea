'use client';

import type { Page } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { BlockTab } from './BlockTab';
import { DesignTab, type DesignAccordionId } from './DesignTab';
import { PageTab } from './PageTab';

export type InspectorTabId = 'block' | 'page' | 'design';

interface InspectorProps {
  activeTab: InspectorTabId;
  onChangeTab: (tab: InspectorTabId) => void;
  designSection?: DesignAccordionId;
  onAnnounce: (msg: string) => void;
  onDeleteBlockWithToast: (pageId: string, blockId: string, label: string) => void;
  onShowQuestion?: (topicId: string) => void;
}

export function Inspector({
  activeTab,
  onChangeTab,
  designSection,
  onAnnounce,
  onDeleteBlockWithToast,
  onShowQuestion,
}: InspectorProps) {
  const doc = useDesignStore((s) => s.doc);
  const selectedBlockId = useDesignStore((s) => s.selectedBlockId);
  const selectBlock = useDesignStore((s) => s.selectBlock);
  const setVariant = useDesignStore((s) => s.setVariant);
  const updateBlockProps = useDesignStore((s) => s.updateBlockProps);
  const moveBlock = useDesignStore((s) => s.moveBlock);
  const duplicateBlock = useDesignStore((s) => s.duplicateBlock);
  const renamePage = useDesignStore((s) => s.renamePage);
  const duplicatePage = useDesignStore((s) => s.duplicatePage);
  const deletePage = useDesignStore((s) => s.deletePage);

  if (!doc) return null;

  const activePage: Page =
    doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];
  const selectedBlock = selectedBlockId
    ? activePage.blocks.find((b) => b.id === selectedBlockId) ?? null
    : null;

  const effectiveTab: InspectorTabId =
    activeTab === 'block' && !selectedBlock ? 'design' : activeTab;

  const tabs: ReadonlyArray<{ id: InspectorTabId; label: string }> = selectedBlock
    ? [
        { id: 'block', label: 'Block' },
        { id: 'page', label: 'Page' },
        { id: 'design', label: 'Design' },
      ]
    : [
        { id: 'page', label: 'Page' },
        { id: 'design', label: 'Design' },
      ];

  return (
    <div className="flex flex-col">
      <div
        role="tablist"
        aria-label="Inspector tabs"
        className="flex border-b border-forest/15 px-2"
      >
        {tabs.map((tab) => {
          const isSelected = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChangeTab(tab.id)}
              className={`min-h-11 flex-1 border-b-2 text-xs font-semibold cursor-pointer ${
                isSelected
                  ? 'border-forest text-forestDeep'
                  : 'border-transparent text-forestDeep/65 hover:text-forestDeep'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mount only the active tab */}
      {effectiveTab === 'block' && selectedBlock ? (
        <BlockTab
          page={activePage}
          block={selectedBlock}
          gradientEnabled={doc.tokens.gradient.enabled}
          onChangeVariant={(v) => setVariant(activePage.id, selectedBlock.id, v)}
          onUpdateProps={(patch, key) =>
            updateBlockProps(activePage.id, selectedBlock.id, patch, key)
          }
          onMove={(dir) => {
            const res = moveBlock(activePage.id, selectedBlock.id, dir);
            if (res.ok) {
              const updatedPage = useDesignStore
                .getState()
                .doc?.pages.find((p) => p.id === activePage.id);
              const pos =
                (updatedPage?.blocks.findIndex((b) => b.id === selectedBlock.id) ?? 0) +
                1;
              const total = updatedPage?.blocks.length ?? activePage.blocks.length;
              onAnnounce(
                `${selectedBlock.type} moved ${dir}. Position ${pos} of ${total}.`,
              );
            }
          }}
          onDuplicate={() => {
            const res = duplicateBlock(activePage.id, selectedBlock.id);
            if (res.ok) onAnnounce(`${selectedBlock.type} duplicated.`);
          }}
          onDelete={() =>
            onDeleteBlockWithToast(
              activePage.id,
              selectedBlock.id,
              selectedBlock.type,
            )
          }
          onShowQuestion={onShowQuestion}
        />
      ) : null}

      {effectiveTab === 'page' ? (
        <PageTab
          key={activePage.id}
          page={activePage}
          totalPages={doc.pages.length}
          selectedBlockId={selectedBlockId}
          onRename={(name) => renamePage(activePage.id, name)}
          onDuplicate={() => duplicatePage(activePage.id)}
          onDelete={() => deletePage(activePage.id)}
          onSelectBlock={(id) => {
            selectBlock(id);
            onChangeTab('block');
          }}
          onMoveBlock={(id, dir) => {
            const res = moveBlock(activePage.id, id, dir);
            if (res.ok) onAnnounce(`Piece moved ${dir}.`);
          }}
        />
      ) : null}

      {effectiveTab === 'design' ? (
        <DesignTab
          openSection={designSection}
          onAnnounce={onAnnounce}
        />
      ) : null}
    </div>
  );
}
