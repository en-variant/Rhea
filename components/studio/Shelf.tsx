'use client';

import {
  BookOpen,
  FileText,
  FormInput,
  Image as ImageIcon,
  LayoutGrid,
  LogIn,
  Mail,
  Megaphone,
  PanelBottom,
  PanelTop,
  Plus,
  ShoppingBag,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG, SHELF_GROUPS } from '@/lib/studio/blocks';
import type { BlockType, Page } from '@/lib/studio/schema';

const ICON_BY_TYPE: Partial<Record<BlockType, typeof PanelTop>> = {
  header: PanelTop,
  hero: Sparkles,
  text: FileText,
  features: LayoutGrid,
  gallery: ImageIcon,
  ctaBanner: Megaphone,
  blogList: BookOpen,
  contactForm: FormInput,
  loginForm: LogIn,
  registerForm: UserPlus,
  newsletter: Mail,
  shopGrid: ShoppingBag,
  footer: PanelBottom,
};

interface ShelfProps {
  activePage: Page;
  storageTooLarge: boolean;
  dragEnabled?: boolean;
  onAdd: (type: BlockType) => void;
  onDragStartType?: (type: BlockType) => void;
  onDragEndType?: () => void;
}

export function Shelf({
  activePage,
  storageTooLarge,
  dragEnabled = true,
  onAdd,
  onDragStartType,
  onDragEndType,
}: ShelfProps) {
  const atPageBlockLimit = activePage.blocks.length >= 20;

  return (
    <div className="space-y-4">
      {SHELF_GROUPS.map((group) => {
        const items = BLOCK_CATALOG.filter((b) => b.group === group);
        if (items.length === 0) return null;

        return (
          <section key={group} aria-label={group}>
            <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-forestDeep/70">
              {group}
            </h3>
            <div className="space-y-2">
              {items.map((entry) => {
                const count = activePage.blocks.filter(
                  (b) => b.type === entry.type,
                ).length;
                const atTypeMax = count >= entry.maxPerPage;
                const disabled = atTypeMax || atPageBlockLimit || storageTooLarge;
                const disabledReason = storageTooLarge
                  ? 'Design is too large to save. Remove a piece.'
                  : atPageBlockLimit
                    ? 'Page limit of 20 pieces reached'
                    : atTypeMax
                      ? entry.maxPerPage === 1
                        ? `Only one ${entry.label.toLowerCase()} per page`
                        : `Maximum of ${entry.maxPerPage} ${entry.label.toLowerCase()} per page`
                      : null;

                const Icon = ICON_BY_TYPE[entry.type] ?? LayoutGrid;

                return (
                  <div
                    key={entry.type}
                    data-shelf-row={entry.type}
                    draggable={dragEnabled && !disabled}
                    onDragStart={(e) => {
                      if (!dragEnabled || disabled) return;
                      e.dataTransfer.setData('application/x-rhea-block', entry.type);
                      e.dataTransfer.setData('text/plain', entry.type);
                      e.dataTransfer.effectAllowed = 'copy';
                      onDragStartType?.(entry.type);
                    }}
                    onDragEnd={() => {
                      onDragEndType?.();
                    }}
                    className={`rounded-xl border border-forest/15 bg-cream p-2.5 ${
                      dragEnabled && !disabled ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Icon
                          className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-forestDeep">
                            {entry.label}
                          </p>
                          <p className="text-[11px] text-forestDeep/75 leading-snug">
                            {entry.purpose}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        disabled={disabled}
                        data-shelf-add={entry.type}
                        aria-label={`Add ${entry.label}`}
                        className="min-h-11! px-2.5! py-1.5! text-xs! shrink-0"
                        onClick={() => onAdd(entry.type)}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                    {disabledReason ? (
                      <p className="mt-1.5 text-[11px] text-[#B8432F]">
                        {disabledReason}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
