'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import type { Page } from '@/lib/studio/schema';

interface PageTabProps {
  page: Page;
  totalPages: number;
  selectedBlockId: string | null;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSelectBlock: (blockId: string) => void;
  onMoveBlock: (blockId: string, dir: 'up' | 'down') => void;
}

export function PageTab({
  page,
  totalPages,
  selectedBlockId,
  onRename,
  onDuplicate,
  onDelete,
  onSelectBlock,
  onMoveBlock,
}: PageTabProps) {
  const [draft, setDraft] = useState(page.name);

  return (
    <div className="space-y-4 p-3 text-xs">
      <div>
        <label htmlFor="page-tab-name" className="mb-1 block font-medium">
          Page name
        </label>
        <input
          id="page-tab-name"
          type="text"
          maxLength={24}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            if (draft.trim()) {
              onRename(draft);
            } else {
              setDraft(page.name);
            }
          }}
          className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2.5 text-xs"
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <Button
          variant="secondary"
          disabled={totalPages >= 8}
          className="min-h-10 px-2.5 py-1.5 text-xs"
          onClick={onDuplicate}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Duplicate
        </Button>
        <Button
          variant="danger"
          disabled={totalPages <= 1}
          className="min-h-10 px-2.5 py-1.5 text-xs"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </Button>
      </div>

      <div className="border-t border-forest/10 pt-3">
        <p className="mb-2 font-mono text-[11px] uppercase text-forestDeep/70">
          Pieces on this page
        </p>
        <div className="space-y-1.5">
          {page.blocks.map((block, idx) => {
            const label = BLOCK_CATALOG_MAP[block.type]?.label ?? block.type;
            const isSelected = block.id === selectedBlockId;
            const isFixed = block.type === 'header' || block.type === 'footer';

            return (
              <div
                key={block.id}
                className={`flex items-center justify-between gap-1 rounded-xl border px-2 py-1.5 ${
                  isSelected
                    ? 'border-forest bg-creamSoft/70'
                    : 'border-forest/15 bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectBlock(block.id)}
                  className="min-h-9 flex-1 text-left font-medium cursor-pointer"
                >
                  {label}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${label} up`}
                    disabled={isFixed || idx <= 1}
                    onClick={() => onMoveBlock(block.id, 'up')}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-forest/15 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${label} down`}
                    disabled={isFixed || idx >= page.blocks.length - 2}
                    onClick={() => onMoveBlock(block.id, 'down')}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-forest/15 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
