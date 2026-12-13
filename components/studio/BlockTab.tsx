'use client';

import {
  ArrowDown,
  ArrowUp,
  HelpCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { KineticActionButton } from './KineticAction';
import { BLOCK_CATALOG_MAP, DEFAULT_COPY } from '@/lib/studio/blocks';
import type {
  Block,
  BlockBackground,
  BlockSpacing,
  ContactField,
  Page,
  RegisterField,
} from '@/lib/studio/schema';

interface BlockTabProps {
  page: Page;
  block: Block;
  gradientEnabled: boolean;
  onChangeVariant: (variant: string) => void;
  onUpdateProps: (patch: Record<string, unknown>, coalesceKey?: string) => void;
  onMove: (dir: 'up' | 'down') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onShowQuestion?: (topicId: string) => void;
}

const ALL_CONTACT_FIELDS: readonly ContactField[] = [
  'name',
  'email',
  'phone',
  'service',
  'budget',
  'message',
];

const ALL_REGISTER_FIELDS: readonly RegisterField[] = [
  'name',
  'email',
  'password',
  'confirmPassword',
  'phone',
];

function CharField({
  id,
  label,
  value,
  max,
  multiline,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  multiline?: boolean;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span className="font-mono text-[11px] text-forestDeep/70">
          {value.length}/{max}
        </span>
      </div>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          maxLength={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-forest/25 bg-white px-2.5 py-1.5 text-xs"
        />
      ) : (
        <input
          id={id}
          type="text"
          maxLength={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2.5 text-xs"
        />
      )}
    </div>
  );
}

export function BlockTab({
  page,
  block,
  gradientEnabled,
  onChangeVariant,
  onUpdateProps,
  onMove,
  onDuplicate,
  onDelete,
  onShowQuestion,
}: BlockTabProps) {
  const entry = BLOCK_CATALOG_MAP[block.type];
  const blockIdx = page.blocks.findIndex((b) => b.id === block.id);
  const typeCount = page.blocks.filter((b) => b.type === block.type).length;
  const canDuplicate = page.blocks.length < 24 && typeCount < entry.maxPerPage;
  const isFixedEdge = block.type === 'header' || block.type === 'footer';

  return (
    <div className="space-y-4 p-3 text-xs">
      <div>
        <h3 className="font-display text-sm font-semibold">{entry.label}</h3>
        <p className="text-[11px] text-forestDeep/70">{entry.purpose}</p>
      </div>

      {entry.variants.length > 1 ? (
        <div>
          <span className="mb-1 block font-medium">Variant</span>
          <div className="flex flex-wrap gap-1">
            {entry.variants.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={block.variant === v}
                onClick={() => onChangeVariant(v)}
                className={`min-h-9 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer ${
                  block.variant === v
                    ? 'border-forest bg-forest text-cream'
                    : 'border-forest/20 bg-white'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Type-specific props */}
      {block.type === 'header' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-siteName`}
            label="Site name"
            value={block.props.siteName}
            max={30}
            onChange={(val) => onUpdateProps({ siteName: val }, 'prop-siteName')}
          />
          <div>
            <label htmlFor={`${block.id}-navStyle`} className="mb-1 block font-medium">
              Navigation style
            </label>
            <select
              id={`${block.id}-navStyle`}
              value={block.props.navStyle}
              onChange={(e) => onUpdateProps({ navStyle: e.target.value })}
              className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs"
            >
              <option value="links">Links</option>
              <option value="dropdown">Dropdown</option>
            </select>
          </div>
          {block.variant === 'withButton' ? (
            <CharField
              id={`${block.id}-ctaLabel`}
              label="Button label"
              value={block.props.ctaLabel ?? 'Get started'}
              max={20}
              onChange={(val) =>
                onUpdateProps({ ctaLabel: val || 'Get started' }, 'prop-ctaLabel')
              }
            />
          ) : null}
        </div>
      ) : null}

      {block.type === 'hero' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-headline`}
            label="Headline"
            value={block.props.headline}
            max={80}
            onChange={(val) => onUpdateProps({ headline: val }, 'prop-headline')}
          />
          <CharField
            id={`${block.id}-subtext`}
            label="Subtext"
            value={block.props.subtext}
            max={200}
            multiline
            onChange={(val) => onUpdateProps({ subtext: val }, 'prop-subtext')}
          />
          <CharField
            id={`${block.id}-primaryLabel`}
            label="Primary button"
            value={block.props.primaryLabel}
            max={24}
            onChange={(val) =>
              onUpdateProps({ primaryLabel: val }, 'prop-primaryLabel')
            }
          />
          <CharField
            id={`${block.id}-secondaryLabel`}
            label="Secondary button"
            value={block.props.secondaryLabel}
            max={24}
            onChange={(val) =>
              onUpdateProps({ secondaryLabel: val }, 'prop-secondaryLabel')
            }
          />
          {block.variant === 'imageLeft' || block.variant === 'imageRight' ? (
            <div>
              <label htmlFor={`${block.id}-ratio`} className="mb-1 block font-medium">
                Image ratio
              </label>
              <select
                id={`${block.id}-ratio`}
                value={block.props.imageRatio ?? '4:3'}
                onChange={(e) => onUpdateProps({ imageRatio: e.target.value })}
                className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs"
              >
                <option value="4:3">4:3</option>
                <option value="1:1">1:1</option>
                <option value="16:9">16:9</option>
              </select>
            </div>
          ) : null}
        </div>
      ) : null}

      {block.type === 'text' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-body`}
            label="Body"
            value={block.props.body}
            max={600}
            multiline
            onChange={(val) => onUpdateProps({ body: val }, 'prop-body')}
          />
          <div>
            <span className="mb-1 block font-medium">Alignment</span>
            <div className="grid grid-cols-2 gap-1">
              {(['left', 'center'] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  aria-pressed={block.props.align === al}
                  onClick={() => onUpdateProps({ align: al })}
                  className={`min-h-9 rounded-lg border capitalize cursor-pointer ${
                    block.props.align === al
                      ? 'border-forest bg-forest text-cream'
                      : 'border-forest/20 bg-white'
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {block.type === 'features' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">
                Items ({block.props.items.length}/6)
              </span>
              <Button
                variant="secondary"
                disabled={block.props.items.length >= 6}
                className="min-h-9 px-2 py-1 text-[11px]"
                onClick={() =>
                  onUpdateProps({
                    items: [
                      ...block.props.items,
                      {
                        title: DEFAULT_COPY.featureTitle,
                        text: DEFAULT_COPY.featureText,
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add item
              </Button>
            </div>
            {block.props.items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-forest/15 bg-creamSoft/40 p-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px]">Item {idx + 1}</span>
                  <Button
                    variant="ghost"
                    aria-label={`Remove item ${idx + 1}`}
                    disabled={block.props.items.length <= 2}
                    className="min-h-8 px-2 py-1 text-[11px]"
                    onClick={() =>
                      onUpdateProps({
                        items: block.props.items.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </Button>
                </div>
                <CharField
                  id={`${block.id}-item-${idx}-title`}
                  label="Title"
                  value={item.title}
                  max={30}
                  onChange={(val) => {
                    const next = block.props.items.map((it, i) =>
                      i === idx ? { ...it, title: val || DEFAULT_COPY.featureTitle } : it,
                    );
                    onUpdateProps({ items: next }, `item-title-${idx}`);
                  }}
                />
                <CharField
                  id={`${block.id}-item-${idx}-text`}
                  label="Text"
                  value={item.text}
                  max={100}
                  onChange={(val) => {
                    const next = block.props.items.map((it, i) =>
                      i === idx ? { ...it, text: val } : it,
                    );
                    onUpdateProps({ items: next }, `item-text-${idx}`);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {block.type === 'contactForm' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-submitLabel`}
            label="Submit button"
            value={block.props.submitLabel}
            max={20}
            onChange={(val) =>
              onUpdateProps({ submitLabel: val || 'Send message' }, 'prop-submit')
            }
          />
          {block.variant === 'detailed' ? (
            <div className="space-y-1">
              <span className="font-medium">Fields</span>
              {ALL_CONTACT_FIELDS.map((f) => {
                const checked = block.props.fields.includes(f);
                const required = f === 'email' || f === 'message';
                return (
                  <label key={f} className="flex min-h-8 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={required}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? ALL_CONTACT_FIELDS.filter(
                              (cand) =>
                                cand === f || block.props.fields.includes(cand),
                            )
                          : block.props.fields.filter((cand) => cand !== f);
                        if (next.length >= 3) {
                          onUpdateProps({ fields: next });
                        }
                      }}
                    />
                    <span className="capitalize">{f}</span>
                  </label>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {block.type === 'loginForm' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={40}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-submitLabel`}
            label="Submit button"
            value={block.props.submitLabel}
            max={20}
            onChange={(val) =>
              onUpdateProps({ submitLabel: val || 'Sign in' }, 'prop-submit')
            }
          />
          <CharField
            id={`${block.id}-altLabel`}
            label="Secondary link"
            value={block.props.altLabel}
            max={30}
            onChange={(val) => onUpdateProps({ altLabel: val }, 'prop-alt')}
          />
          <label className="flex min-h-9 items-center justify-between">
            <span>Show remember me</span>
            <input
              type="checkbox"
              checked={block.props.showRemember}
              onChange={(e) =>
                onUpdateProps({ showRemember: e.target.checked })
              }
            />
          </label>
          <label className="flex min-h-9 items-center justify-between">
            <span>Show forgot password</span>
            <input
              type="checkbox"
              checked={block.props.showForgot}
              onChange={(e) => onUpdateProps({ showForgot: e.target.checked })}
            />
          </label>
        </div>
      ) : null}

      {block.type === 'footer' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-siteName`}
            label="Site name"
            value={block.props.siteName}
            max={30}
            onChange={(val) => onUpdateProps({ siteName: val }, 'prop-siteName')}
          />
          <CharField
            id={`${block.id}-copyright`}
            label="Copyright"
            value={block.props.copyright}
            max={60}
            onChange={(val) =>
              onUpdateProps({ copyright: val }, 'prop-copyright')
            }
          />
        </div>
      ) : null}

      {block.type === 'registerForm' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={40}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-submitLabel`}
            label="Submit button"
            value={block.props.submitLabel}
            max={20}
            onChange={(val) =>
              onUpdateProps({ submitLabel: val || 'Create account' }, 'prop-submit')
            }
          />
          <div className="space-y-1">
            <span className="font-medium">Fields</span>
            {ALL_REGISTER_FIELDS.map((f) => {
              const checked = block.props.fields.includes(f);
              const required = f === 'email' || f === 'password';
              return (
                <label key={f} className="flex min-h-8 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={required}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? ALL_REGISTER_FIELDS.filter(
                            (cand) =>
                              cand === f || block.props.fields.includes(cand),
                          )
                        : block.props.fields.filter((cand) => cand !== f);
                      if (next.length >= 2) {
                        onUpdateProps({ fields: next });
                      }
                    }}
                  />
                  <span className="capitalize">{f}</span>
                </label>
              );
            })}
          </div>
          <label className="flex min-h-9 items-center justify-between">
            <span>Show terms checkbox</span>
            <input
              type="checkbox"
              checked={block.props.showTerms}
              onChange={(e) => onUpdateProps({ showTerms: e.target.checked })}
            />
          </label>
        </div>
      ) : null}

      {block.type === 'newsletter' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-buttonLabel`}
            label="Button label"
            value={block.props.buttonLabel}
            max={20}
            onChange={(val) =>
              onUpdateProps({ buttonLabel: val || 'Subscribe' }, 'prop-btn')
            }
          />
        </div>
      ) : null}

      {block.type === 'ctaBanner' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={80}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <CharField
            id={`${block.id}-subtext`}
            label="Subtext"
            value={block.props.subtext}
            max={160}
            multiline
            onChange={(val) => onUpdateProps({ subtext: val }, 'prop-subtext')}
          />
          <CharField
            id={`${block.id}-buttonLabel`}
            label="Button label"
            value={block.props.buttonLabel}
            max={24}
            onChange={(val) =>
              onUpdateProps({ buttonLabel: val }, 'prop-btn')
            }
          />
        </div>
      ) : null}

      {block.type === 'gallery' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <div>
            <div className="mb-1 flex justify-between">
              <label htmlFor={`${block.id}-count`} className="font-medium">
                Images
              </label>
              <span className="font-mono">{block.props.count}</span>
            </div>
            <input
              id={`${block.id}-count`}
              type="range"
              min={3}
              max={12}
              value={block.props.count}
              onChange={(e) =>
                onUpdateProps({ count: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor={`${block.id}-ratio`} className="mb-1 block font-medium">
              Image ratio
            </label>
            <select
              id={`${block.id}-ratio`}
              value={block.props.ratio}
              onChange={(e) => onUpdateProps({ ratio: e.target.value })}
              className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs"
            >
              <option value="1:1">1:1</option>
              <option value="4:3">4:3</option>
              <option value="16:9">16:9</option>
            </select>
          </div>
        </div>
      ) : null}

      {block.type === 'blogList' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <div>
            <div className="mb-1 flex justify-between">
              <label htmlFor={`${block.id}-count`} className="font-medium">
                Posts
              </label>
              <span className="font-mono">{block.props.count}</span>
            </div>
            <input
              id={`${block.id}-count`}
              type="range"
              min={2}
              max={6}
              value={block.props.count}
              onChange={(e) =>
                onUpdateProps({ count: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>
      ) : null}

      {block.type === 'shopGrid' ? (
        <div className="space-y-3">
          <CharField
            id={`${block.id}-heading`}
            label="Heading"
            value={block.props.heading}
            max={60}
            onChange={(val) => onUpdateProps({ heading: val }, 'prop-heading')}
          />
          <div>
            <div className="mb-1 flex justify-between">
              <label htmlFor={`${block.id}-count`} className="font-medium">
                Products
              </label>
              <span className="font-mono">{block.props.count}</span>
            </div>
            <input
              id={`${block.id}-count`}
              type="range"
              min={3}
              max={8}
              value={block.props.count}
              onChange={(e) =>
                onUpdateProps({ count: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
          <CharField
            id={`${block.id}-buttonLabel`}
            label="Button label"
            value={block.props.buttonLabel}
            max={24}
            onChange={(val) =>
              onUpdateProps({ buttonLabel: val }, 'prop-btn')
            }
          />
        </div>
      ) : null}

      {block.type !== 'header' &&
      block.type !== 'hero' &&
      block.type !== 'text' &&
      block.type !== 'features' &&
      block.type !== 'contactForm' &&
      block.type !== 'loginForm' &&
      block.type !== 'footer' &&
      block.type !== 'registerForm' &&
      block.type !== 'newsletter' &&
      block.type !== 'ctaBanner' &&
      block.type !== 'gallery' &&
      block.type !== 'blogList' &&
      block.type !== 'shopGrid' ? (
        <TierABlockFields block={block} onUpdateProps={onUpdateProps} />
      ) : null}

      {/* Common background & spacing */}
      <div className="space-y-3 border-t border-forest/10 pt-3">
        <div>
          <label htmlFor={`${block.id}-bg`} className="mb-1 block font-medium">
            Background
          </label>
          <select
            id={`${block.id}-bg`}
            value={block.props.background}
            onChange={(e) =>
              onUpdateProps({ background: e.target.value as BlockBackground })
            }
            className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs"
          >
            <option value="default">Default</option>
            <option value="surface">Surface</option>
            <option value="primary">Primary</option>
            {gradientEnabled ? <option value="gradient">Gradient</option> : null}
          </select>
        </div>

        <div>
          <span className="mb-1 block font-medium">Spacing</span>
          <div className="grid grid-cols-3 gap-1">
            {(['inherit', 'tight', 'airy'] as const).map((sp: BlockSpacing) => (
              <button
                key={sp}
                type="button"
                aria-pressed={block.props.spacing === sp}
                onClick={() => onUpdateProps({ spacing: sp })}
                className={`min-h-9 rounded-lg border capitalize cursor-pointer ${
                  block.props.spacing === sp
                    ? 'border-forest bg-forest text-cream'
                    : 'border-forest/20 bg-white'
                }`}
              >
                {sp}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="space-y-2 border-t border-forest/10 pt-3">
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            variant="secondary"
            disabled={isFixedEdge || blockIdx <= 1}
            className="min-h-10 px-2 py-1.5 text-xs"
            onClick={() => onMove('up')}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            Move up
          </Button>
          <Button
            variant="secondary"
            disabled={isFixedEdge || blockIdx >= page.blocks.length - 2}
            className="min-h-10 px-2 py-1.5 text-xs"
            onClick={() => onMove('down')}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Move down
          </Button>
          <KineticActionButton
            kind="copy"
            label="Duplicate"
            feedbackLabel="Duplicated!"
            variant="secondary"
            disabled={!canDuplicate}
            className="min-h-10 px-2 py-1.5 text-xs"
            onClick={onDuplicate}
          />
          <KineticActionButton
            kind="delete"
            label="Delete"
            variant="danger"
            className="min-h-10 px-2 py-1.5 text-xs"
            actionDelayMs={280}
            onClick={onDelete}
          />
        </div>

        {block.fromTopicId && onShowQuestion ? (
          <Button
            variant="ghost"
            className="min-h-10 w-full px-2 py-1.5 text-xs"
            onClick={() => onShowQuestion(block.fromTopicId!)}
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Show the question
          </Button>
        ) : null}
      </div>
    </div>
  );
}

const STRING_FIELD_CONFIG: ReadonlyArray<{
  key: string;
  label: string;
  max: number;
  multiline?: boolean;
}> = [
  { key: 'heading', label: 'Heading', max: 60 },
  { key: 'title', label: 'Title', max: 60 },
  { key: 'text', label: 'Text', max: 100 },
  { key: 'body', label: 'Body', max: 400, multiline: true },
  { key: 'description', label: 'Description', max: 240, multiline: true },
  { key: 'message', label: 'Message', max: 160, multiline: true },
  { key: 'caption', label: 'Caption', max: 120 },
  { key: 'address', label: 'Address', max: 120 },
  { key: 'note', label: 'Note', max: 80 },
  { key: 'price', label: 'Price', max: 20 },
  { key: 'currency', label: 'Currency', max: 4 },
  { key: 'buttonLabel', label: 'Button label', max: 24 },
  { key: 'submitLabel', label: 'Submit label', max: 24 },
  { key: 'linkLabel', label: 'Link label', max: 24 },
];

function TierABlockFields({
  block,
  onUpdateProps,
}: {
  block: Block;
  onUpdateProps: (patch: Record<string, unknown>, coalesceKey?: string) => void;
}) {
  const props = block.props as Record<string, unknown>;
  const items = Array.isArray(props.items) ? (props.items as unknown[]) : null;
  const paymentMethods = Array.isArray(props.paymentMethods)
    ? (props.paymentMethods as string[])
    : null;

  return (
    <div className="space-y-3">
      {STRING_FIELD_CONFIG.map((cfg) => {
        const val = props[cfg.key];
        if (typeof val !== 'string') return null;
        return (
          <CharField
            key={cfg.key}
            id={`${block.id}-${cfg.key}`}
            label={cfg.label}
            value={val}
            max={cfg.max}
            multiline={cfg.multiline}
            onChange={(next) =>
              onUpdateProps({ [cfg.key]: next }, `prop-${cfg.key}`)
            }
          />
        );
      })}

      {typeof props.columns === 'number' ? (
        <div>
          <div className="mb-1 flex justify-between">
            <label htmlFor={`${block.id}-columns`} className="font-medium">
              Columns
            </label>
            <span className="font-mono">{props.columns}</span>
          </div>
          <input
            id={`${block.id}-columns`}
            type="range"
            min={2}
            max={4}
            value={props.columns}
            onChange={(e) =>
              onUpdateProps({ columns: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>
      ) : null}

      {paymentMethods ? (
        <div className="space-y-2 border-t border-forest/10 pt-2">
          <span className="block font-medium">Payment methods</span>
          {paymentMethods.map((method, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label={`Payment method ${idx + 1}`}
                value={method}
                maxLength={30}
                onChange={(e) => {
                  const next = paymentMethods.map((m, i) =>
                    i === idx ? e.target.value : m,
                  );
                  onUpdateProps({ paymentMethods: next }, `pm-${idx}`);
                }}
                className="min-h-8 flex-1 rounded-lg border border-forest/20 bg-white px-2 text-xs"
              />
              {paymentMethods.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remove ${method}`}
                  onClick={() =>
                    onUpdateProps({
                      paymentMethods: paymentMethods.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-[#B8432F] px-1.5 py-1 cursor-pointer"
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {items ? (
        <div className="space-y-2 border-t border-forest/10 pt-2">
          <div className="flex items-center justify-between">
            <span className="font-medium">Items ({items.length})</span>
            {items.length < 12 && block.type !== 'pricingTable' ? (
              <button
                type="button"
                onClick={() => {
                  const last = items[items.length - 1];
                  const clone =
                    typeof last === 'string'
                      ? 'New item'
                      : { ...(last as Record<string, unknown>) };
                  onUpdateProps({ items: [...items, clone] });
                }}
                className="text-xs font-medium text-forest underline cursor-pointer"
              >
                + Add item
              </button>
            ) : null}
          </div>
          {items.map((item, idx) => {
            if (typeof item === 'string') {
              return (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label={`Item ${idx + 1}`}
                    value={item}
                    maxLength={30}
                    onChange={(e) => {
                      const next = items.map((v, i) =>
                        i === idx ? e.target.value : v,
                      );
                      onUpdateProps({ items: next }, `item-${idx}`);
                    }}
                    className="min-h-8 flex-1 rounded-lg border border-forest/20 bg-white px-2 text-xs"
                  />
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProps({
                          items: items.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-[#B8432F] px-1.5 cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              );
            }
            const obj = item as Record<string, string>;
            const entries = Object.entries(obj).filter(
              ([, v]) => typeof v === 'string',
            );
            return (
              <div
                key={idx}
                className="space-y-1.5 rounded-lg border border-forest/15 bg-white p-2"
              >
                <div className="flex items-center justify-between text-[11px] text-forestDeep/70">
                  <span>Item {idx + 1}</span>
                  {items.length > 1 &&
                  !(block.type === 'pricingTable' && items.length <= 2) ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProps({
                          items: items.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-[#B8432F] cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                {entries.map(([k, v]) => (
                  <input
                    key={k}
                    type="text"
                    aria-label={`Item ${idx + 1} ${k}`}
                    value={v}
                    onChange={(e) => {
                      const next = items.map((row, i) =>
                        i === idx
                          ? { ...(row as Record<string, unknown>), [k]: e.target.value }
                          : row,
                      );
                      onUpdateProps({ items: next }, `item-${idx}-${k}`);
                    }}
                    className="min-h-8 w-full rounded border border-forest/20 px-2 text-xs"
                  />
                ))}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
