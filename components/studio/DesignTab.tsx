'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import {
  type DerivedTokenKey,
  type HarmonyId,
  type SchemeId,
} from '@/lib/studio/color';
import { contrast, onColor } from '@/lib/studio/contrast';
import { deriveGradientCss, deriveTypeScale } from '@/lib/studio/derive';
import { FONTS } from '@/lib/studio/fonts';
import { STUDIO_FONT_STACKS } from '@/lib/studio/fontsLoader';
import { GRADIENT_PRESETS } from '@/lib/studio/gradients';
import { PALETTES } from '@/lib/studio/palettes';
import {
  normalizeHex,
  type Buttons,
  type Colors,
  type FontId,
  type GradientUsedOn,
  type Inputs,
  type Layout,
  type Shape,
  type Tokens,
  type Typography,
} from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { STYLE_PRESETS, type StylePreset } from '@/lib/studio/styles';
import { useTokenControl } from './useTokenControl';

export type DesignAccordionId =
  | 'presets'
  | 'colors'
  | 'gradient'
  | 'typography'
  | 'shape'
  | 'buttons'
  | 'inputs'
  | 'layout';

const SECTIONS: ReadonlyArray<{ id: DesignAccordionId; title: string }> = [
  { id: 'presets', title: 'Presets' },
  { id: 'colors', title: 'Colours' },
  { id: 'gradient', title: 'Gradient' },
  { id: 'typography', title: 'Typography' },
  { id: 'shape', title: 'Shape and spacing' },
  { id: 'buttons', title: 'Buttons' },
  { id: 'inputs', title: 'Forms' },
  { id: 'layout', title: 'Layout' },
];

const COLOR_ROLES: ReadonlyArray<{ key: keyof Colors; label: string }> = [
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'text', label: 'Text' },
  { key: 'muted', label: 'Muted' },
  { key: 'border', label: 'Border' },
];

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let r: number;
  let g: number;
  let b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (n: number) =>
    Math.round(Math.max(0, Math.min(255, n * 255)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Move lightness in HSL up to 20 steps to find nearest accessible variant. */
function suggestAccessibleHex(fg: string, bg: string, minRatio: number): string | null {
  const [h, s, l] = hexToHsl(fg);
  for (let step = 1; step <= 20; step++) {
    const delta = step * 0.04;
    for (const dir of [-1, 1]) {
      const nextL = Math.max(0, Math.min(1, l + dir * delta));
      const candidate = hslToHex(h, s, nextL);
      if (contrast(candidate, bg) >= minRatio) {
        return candidate;
      }
    }
  }
  return null;
}

interface DesignTabProps {
  openSection?: DesignAccordionId;
  onAnnounce: (msg: string) => void;
  staggerSections?: boolean;
}

export function DesignTab({
  openSection: initialOpen,
  onAnnounce,
  staggerSections = false,
}: DesignTabProps) {
  const tokens = useDesignStore((s) => s.doc?.tokens);
  const colorSystem = useDesignStore((s) => s.doc?.colorSystem);
  const applyStylePreset = useDesignStore((s) => s.applyStylePreset);
  const applyHarmony = useDesignStore((s) => s.applyHarmony);
  const applyScheme = useDesignStore((s) => s.applyScheme);
  const applyLinkGradient = useDesignStore((s) => s.applyLinkGradient);
  const setManualToken = useDesignStore((s) => s.setManualToken);
  const resetManualToken = useDesignStore((s) => s.resetManualToken);
  const resetAllManualTokens = useDesignStore((s) => s.resetAllManualTokens);
  const { previewGroup, commitGroup, scheduleCommit } = useTokenControl();
  const prefersReducedMotion = useReducedMotion() ?? false;

  const [openId, setOpenId] = useState<DesignAccordionId>(initialOpen ?? 'presets');
  const [confirmStyle, setConfirmStyle] = useState<StylePreset | null>(null);
  const [hexDrafts, setHexDrafts] = useState<Partial<Record<keyof Colors, string>>>({});
  const [hexErrors, setHexErrors] = useState<Partial<Record<keyof Colors, string>>>({});
  const [suggestions, setSuggestions] = useState<Record<string, { role: keyof Colors; hex: string }>>({});
  const [formLabError, setFormLabError] = useState(false);

  if (!tokens) return null;

  return (
    <div className="divide-y divide-forest/15">
      {SECTIONS.map((sec, index) => {
        const isOpen = openId === sec.id;
        return (
          <motion.div
            key={sec.id}
            initial={
              staggerSections && !prefersReducedMotion
                ? { opacity: 0, y: -6 }
                : false
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.18,
              delay: staggerSections && !prefersReducedMotion ? index * 0.035 : 0,
            }}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(sec.id)}
              className="flex w-full min-h-11 items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-forestDeep hover:bg-creamSoft/60 cursor-pointer"
            >
              <span>{sec.title}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {isOpen ? (
              <div className="space-y-4 px-3 pb-4 pt-1 text-xs">
                {sec.id === 'presets' ? (
                  <PresetsSection
                    tokens={tokens}
                    onApplyPalette={(colors, name) => {
                      commitGroup('colors', colors);
                      onAnnounce(`Applied ${name} palette.`);
                    }}
                    onApplyGradient={(grad, name) => {
                      commitGroup('gradient', grad);
                      onAnnounce(`Applied ${name} gradient.`);
                    }}
                    onRequestStyle={setConfirmStyle}
                  />
                ) : null}

                {sec.id === 'colors' ? (
                  <div className="space-y-4">
                    <ColorSystemControls
                      tokens={tokens}
                      colorSystem={colorSystem}
                      onHarmony={(h) => {
                        applyHarmony(h);
                        onAnnounce(`Colour harmony set to ${h}.`);
                      }}
                      onScheme={(s) => {
                        applyScheme(s);
                        onAnnounce(`Background style set to ${s}.`);
                      }}
                      onLinkGradient={(linked) => {
                        applyLinkGradient(linked);
                        onAnnounce(
                          linked
                            ? 'Hero gradient now follows Main colour.'
                            : 'Hero gradient unlinked from Main colour.',
                        );
                      }}
                      onManualToken={(k, hex) => {
                        setManualToken(k, hex);
                        onAnnounce(`${k} set by hand to ${hex}.`);
                      }}
                      onResetToken={(k) => {
                        resetManualToken(k);
                        onAnnounce(`${k} reset to follow Main colour.`);
                      }}
                      onResetAll={() => {
                        resetAllManualTokens();
                        onAnnounce('All by-hand colours reset.');
                      }}
                    />
                    <ColoursSection
                      colors={tokens.colors}
                      hexDrafts={hexDrafts}
                      hexErrors={hexErrors}
                      suggestions={suggestions}
                    onColorInput={(role, hex) => {
                      const next = { ...tokens.colors, [role]: hex };
                      setHexDrafts((d) => ({ ...d, [role]: hex }));
                      setHexErrors((e) => ({ ...e, [role]: undefined }));
                      previewGroup('colors', next);
                    }}
                    onColorCommit={(role, hex) => {
                      const next = { ...tokens.colors, [role]: hex };
                      commitGroup('colors', next, `color-${role}`);
                      onAnnounce(`${role} colour changed to ${hex}.`);
                    }}
                    onHexChange={(role, raw) => {
                      setHexDrafts((d) => ({ ...d, [role]: raw }));
                      const norm = normalizeHex(raw);
                      if (!norm) {
                        setHexErrors((e) => ({
                          ...e,
                          [role]: 'Enter #RGB or #RRGGBB.',
                        }));
                        return;
                      }
                      setHexErrors((e) => ({ ...e, [role]: undefined }));
                      const next = { ...tokens.colors, [role]: norm };
                      scheduleCommit('colors', next, `color-${role}`);
                    }}
                    onHexBlur={(role) => {
                      const draft = hexDrafts[role];
                      if (draft !== undefined) {
                        const norm = normalizeHex(draft);
                        if (!norm) {
                          // Keep previous valid value in store
                          setHexErrors((e) => ({
                            ...e,
                            [role]: 'Enter #RGB or #RRGGBB.',
                          }));
                        } else {
                          commitGroup(
                            'colors',
                            { ...tokens.colors, [role]: norm },
                            `color-${role}`,
                          );
                        }
                      }
                    }}
                    onSuggestFix={(pairKey, role, fg, bg, min) => {
                      const hex = suggestAccessibleHex(fg, bg, min);
                      if (hex) {
                        setSuggestions((s) => ({ ...s, [pairKey]: { role, hex } }));
                      }
                    }}
                    onApplyFix={(pairKey, role, hex) => {
                      const next = { ...tokens.colors, [role]: hex };
                      setHexDrafts((d) => ({ ...d, [role]: hex }));
                      setHexErrors((e) => ({ ...e, [role]: undefined }));
                      commitGroup('colors', next);
                      setSuggestions((s) => {
                        const copy = { ...s };
                        delete copy[pairKey];
                        return copy;
                      });
                      onAnnounce(`${role} colour changed to ${hex}.`);
                    }}
                  />
                  </div>
                ) : null}

                {sec.id === 'gradient' ? (
                  <GradientSection
                    gradient={tokens.gradient}
                    onPreview={(g) => previewGroup('gradient', g)}
                    onSchedule={(g, key) => scheduleCommit('gradient', g, key)}
                    onCommit={(g, key) => commitGroup('gradient', g, key)}
                  />
                ) : null}

                {sec.id === 'typography' ? (
                  <TypographySection
                    typography={tokens.typography}
                    onPreview={(t) => previewGroup('typography', t)}
                    onCommit={(t, key) => commitGroup('typography', t, key)}
                  />
                ) : null}

                {sec.id === 'shape' ? (
                  <ShapeSection
                    shape={tokens.shape}
                    onCommit={(s) => commitGroup('shape', s)}
                  />
                ) : null}

                {sec.id === 'buttons' ? (
                  <ButtonsSection
                    buttons={tokens.buttons}
                    onCommit={(b) => commitGroup('buttons', b)}
                  />
                ) : null}

                {sec.id === 'inputs' ? (
                  <FormsSection
                    inputs={tokens.inputs}
                    showError={formLabError}
                    onToggleError={setFormLabError}
                    onCommit={(i) => commitGroup('inputs', i)}
                  />
                ) : null}

                {sec.id === 'layout' ? (
                  <LayoutSection
                    layout={tokens.layout}
                    onCommit={(l) => commitGroup('layout', l)}
                  />
                ) : null}
              </div>
            ) : null}
          </motion.div>
        );
      })}

      {confirmStyle ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Apply style preset"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmStyle(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-forest/15 bg-cream p-5 shadow-lg">
            <h3 className="font-display text-lg font-semibold">
              Apply {confirmStyle.name}?
            </h3>
            <p className="mt-2 text-sm text-forestDeep/80">
              This overwrites all your current colour, font, shape, button, form, and layout choices.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="secondary"
                className="min-h-11 px-4 py-2 text-sm"
                onClick={() => setConfirmStyle(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="min-h-11 px-4 py-2 text-sm"
                onClick={() => {
                  applyStylePreset(confirmStyle.tokens);
                  onAnnounce(`Applied ${confirmStyle.name} style.`);
                  setConfirmStyle(null);
                }}
              >
                Apply style
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PresetsSection({
  tokens,
  onApplyPalette,
  onApplyGradient,
  onRequestStyle,
}: {
  tokens: Tokens;
  onApplyPalette: (colors: Colors, name: string) => void;
  onApplyGradient: (grad: Tokens['gradient'], name: string) => void;
  onRequestStyle: (preset: StylePreset) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 font-mono text-[11px] uppercase text-forestDeep/70">
          Palettes
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onApplyPalette({ ...p.colors }, p.name)}
              className="flex min-h-11 flex-col items-start gap-1 rounded-xl border border-forest/15 bg-creamSoft/40 p-2 text-left hover:border-forest cursor-pointer"
            >
              <span className="font-medium text-[11px]">{p.name}</span>
              <span className="flex gap-1">
                {[p.colors.primary, p.colors.secondary, p.colors.accent, p.colors.background].map(
                  (c, idx) => (
                    <span
                      key={idx}
                      className="h-3.5 w-3.5 rounded-full border border-forest/20"
                      style={{ backgroundColor: c }}
                    />
                  ),
                )}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[11px] uppercase text-forestDeep/70">
          Gradient presets
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {GRADIENT_PRESETS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() =>
                onApplyGradient(
                  {
                    enabled: true,
                    kind: g.kind,
                    angle: g.angle,
                    stops: g.stops.map((s) => ({ ...s })),
                    usedOn:
                      tokens.gradient.usedOn.length > 0
                        ? [...tokens.gradient.usedOn]
                        : ['hero'],
                  },
                  g.name,
                )
              }
              className="flex min-h-11 flex-col items-start gap-1 rounded-xl border border-forest/15 bg-creamSoft/40 p-2 text-left hover:border-forest cursor-pointer"
            >
              <span className="font-medium text-[11px]">{g.name}</span>
              <span
                className="h-3 w-full rounded"
                style={{ backgroundImage: deriveGradientCss(g) }}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[11px] uppercase text-forestDeep/70">
          Style starting points
        </p>
        <div className="flex flex-col gap-1.5">
          {STYLE_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              variant="secondary"
              className="min-h-11 w-full justify-start px-3 py-2 text-xs"
              onClick={() => onRequestStyle(preset)}
            >
              {preset.name}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

const DERIVED_TOKEN_LABELS: ReadonlyArray<{
  key: DerivedTokenKey;
  label: string;
}> = [
  { key: 'primary', label: 'Main' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'accent', label: 'Accent' },
  { key: 'bg', label: 'Page background' },
  { key: 'surface', label: 'Card surface' },
  { key: 'text', label: 'Body text' },
  { key: 'textMuted', label: 'Muted text' },
  { key: 'border', label: 'Border' },
  { key: 'heroFrom', label: 'Hero start' },
  { key: 'heroTo', label: 'Hero end' },
  { key: 'link', label: 'Link' },
  { key: 'footerBg', label: 'Footer background' },
  { key: 'focus', label: 'Focus ring' },
];

function getDerivedTokenHex(
  key: DerivedTokenKey,
  tokens: Tokens,
  colorSystem: ReturnType<typeof useDesignStore.getState>['doc'] extends infer D
    ? D extends { colorSystem?: infer C }
      ? C
      : undefined
    : undefined,
): string {
  const override = colorSystem?.manual?.find((o) => o.token === key);
  if (override) return override.hex;
  switch (key) {
    case 'primary':
      return tokens.colors.primary;
    case 'secondary':
      return tokens.colors.secondary;
    case 'accent':
      return tokens.colors.accent;
    case 'bg':
      return tokens.colors.background;
    case 'surface':
      return tokens.colors.surface;
    case 'text':
      return tokens.colors.text;
    case 'textMuted':
      return tokens.colors.muted;
    case 'border':
      return tokens.colors.border;
    case 'heroFrom':
      return tokens.gradient.stops[0]?.color ?? tokens.colors.primary;
    case 'heroTo':
      return (
        tokens.gradient.stops[tokens.gradient.stops.length - 1]?.color ??
        tokens.colors.accent
      );
    case 'link':
      return tokens.colors.primary;
    case 'footerBg':
      return tokens.colors.secondary;
    case 'focus':
      return tokens.colors.primary;
    default:
      return tokens.colors.primary;
  }
}

function ColorSystemControls({
  tokens,
  colorSystem,
  onHarmony,
  onScheme,
  onLinkGradient,
  onManualToken,
  onResetToken,
  onResetAll,
}: {
  tokens: Tokens;
  colorSystem: NonNullable<
    ReturnType<typeof useDesignStore.getState>['doc']
  >['colorSystem'];
  onHarmony: (h: HarmonyId) => void;
  onScheme: (s: SchemeId) => void;
  onLinkGradient: (linked: boolean) => void;
  onManualToken: (k: DerivedTokenKey, hex: string) => void;
  onResetToken: (k: DerivedTokenKey) => void;
  onResetAll: () => void;
}) {
  const harmony = colorSystem?.harmony ?? 'analogous';
  const scheme = colorSystem?.scheme ?? 'light';
  const linkGradient = tokens.link?.gradient ?? colorSystem?.linkGradient ?? true;
  const manualRoles = tokens.manual ?? [];
  const overrides = colorSystem?.manual ?? [];
  const hasManual = manualRoles.length > 0 || overrides.length > 0 || !linkGradient;

  return (
    <div className="space-y-3 rounded-xl border border-forest/15 bg-creamSoft/40 p-2.5">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 text-xs">
        <span className="font-medium text-forestDeep">
          Matching colours: {linkGradient && manualRoles.length === 0 && overrides.length === 0 ? 'On' : 'Custom'}
        </span>
        {hasManual ? (
          <button
            type="button"
            onClick={onResetAll}
            className="text-[11px] font-medium text-forest underline cursor-pointer"
          >
            Reset to matching colours
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="block text-[11px] font-medium text-forestDeep">
            Colour harmony
          </span>
          <select
            aria-label="Colour harmony"
            value={harmony}
            onChange={(e) => onHarmony(e.target.value as HarmonyId)}
            className="min-h-9 w-full rounded-lg border border-forest/20 bg-white px-2 text-xs text-forestDeep"
          >
            <option value="mono">Monochrome</option>
            <option value="analogous">Analogous</option>
            <option value="complement">Complementary</option>
            <option value="triad">Triadic</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] font-medium text-forestDeep">
            Background style
          </span>
          <select
            aria-label="Background style"
            value={scheme}
            onChange={(e) => onScheme(e.target.value as SchemeId)}
            className="min-h-9 w-full rounded-lg border border-forest/20 bg-white px-2 text-xs text-forestDeep"
          >
            <option value="light">Light</option>
            <option value="soft">Soft</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <label className="flex min-h-9 items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 cursor-pointer">
        <span className="text-xs font-medium text-forestDeep">
          Matching colours (hero blend)
        </span>
        <input
          type="checkbox"
          aria-label="Matching colours"
          checked={linkGradient}
          onChange={(e) => onLinkGradient(e.target.checked)}
          className="h-4 w-4 accent-forest"
        />
      </label>

      {!linkGradient ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-forest/15 bg-white p-2">
          {(['heroFrom', 'heroTo'] as const).map((key) => {
            const hex = getDerivedTokenHex(key, tokens, colorSystem);
            return (
              <label key={key} className="flex items-center justify-between gap-1.5 text-xs">
                <span className="text-forestDeep">
                  {key === 'heroFrom' ? 'Hero start' : 'Hero end'}
                </span>
                <input
                  type="color"
                  aria-label={key === 'heroFrom' ? 'Hero start colour' : 'Hero end colour'}
                  value={hex}
                  onChange={(e) => onManualToken(key, e.target.value.toUpperCase())}
                  className="h-6 w-8 cursor-pointer rounded border border-forest/20 bg-transparent p-0"
                />
              </label>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase text-forestDeep/70">
            Palette tokens
          </span>
          {overrides.length > 0 ? (
            <button
              type="button"
              onClick={onResetAll}
              className="text-[11px] font-medium text-forest underline cursor-pointer"
            >
              Reset all by-hand colours
            </button>
          ) : null}
        </div>
        <div className="space-y-1">
          {DERIVED_TOKEN_LABELS.map(({ key, label }) => {
            const hex = getDerivedTokenHex(key, tokens, colorSystem);
            const isOverridden = overrides.some((o) => o.token === key);
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="color"
                    aria-label={`${label} derived colour`}
                    value={hex}
                    onChange={(e) => onManualToken(key, e.target.value.toUpperCase())}
                    className="h-5 w-5 shrink-0 cursor-pointer rounded border border-forest/20 bg-transparent p-0"
                  />
                  <span className="truncate text-xs text-forestDeep">{label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] text-forestDeep/70">
                    {hex}
                  </span>
                  {isOverridden ? (
                    <button
                      type="button"
                      onClick={() => onResetToken(key)}
                      className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[#B8432F] hover:bg-creamSoft cursor-pointer"
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ColoursSection({
  colors,
  hexDrafts,
  hexErrors,
  suggestions,
  onColorInput,
  onColorCommit,
  onHexChange,
  onHexBlur,
  onSuggestFix,
  onApplyFix,
}: {
  colors: Colors;
  hexDrafts: Partial<Record<keyof Colors, string>>;
  hexErrors: Partial<Record<keyof Colors, string>>;
  suggestions: Record<string, { role: keyof Colors; hex: string }>;
  onColorInput: (role: keyof Colors, hex: string) => void;
  onColorCommit: (role: keyof Colors, hex: string) => void;
  onHexChange: (role: keyof Colors, raw: string) => void;
  onHexBlur: (role: keyof Colors) => void;
  onSuggestFix: (
    pairKey: string,
    role: keyof Colors,
    fg: string,
    bg: string,
    min: number,
  ) => void;
  onApplyFix: (pairKey: string, role: keyof Colors, hex: string) => void;
}) {
  const checks = [
    {
      key: 'text-bg',
      label: 'Text on background',
      fg: colors.text,
      bg: colors.background,
      min: 4.5,
      fixRole: 'text' as const,
      infoOnly: false,
    },
    {
      key: 'text-surface',
      label: 'Text on surface',
      fg: colors.text,
      bg: colors.surface,
      min: 4.5,
      fixRole: 'text' as const,
      infoOnly: false,
    },
    {
      key: 'onPrimary-primary',
      label: 'On primary',
      fg: onColor(colors.primary),
      bg: colors.primary,
      min: 4.5,
      fixRole: 'primary' as const,
      infoOnly: false,
    },
    {
      key: 'onAccent-accent',
      label: 'On accent',
      fg: onColor(colors.accent),
      bg: colors.accent,
      min: 4.5,
      fixRole: 'accent' as const,
      infoOnly: false,
    },
    {
      key: 'muted-bg',
      label: 'Muted on background',
      fg: colors.muted,
      bg: colors.background,
      min: 4.5,
      fixRole: 'muted' as const,
      infoOnly: false,
    },
    {
      key: 'border-bg',
      label: 'Border on background (info)',
      fg: colors.border,
      bg: colors.background,
      min: 1.5,
      fixRole: 'border' as const,
      infoOnly: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {COLOR_ROLES.map(({ key, label }) => {
          const val = hexDrafts[key] ?? colors[key];
          const err = hexErrors[key];
          return (
            <div key={key}>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`hex-${key}`} className="font-medium">
                  {label}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label={`${label} colour picker`}
                    value={colors[key]}
                    onInput={(e) =>
                      onColorInput(key, (e.target as HTMLInputElement).value.toUpperCase())
                    }
                    onChange={(e) =>
                      onColorCommit(key, e.target.value.toUpperCase())
                    }
                    className="h-9 w-9 cursor-pointer rounded border border-forest/20 bg-transparent p-0.5"
                  />
                  <input
                    id={`hex-${key}`}
                    type="text"
                    aria-label={`${label} hex`}
                    value={val}
                    onChange={(e) => onHexChange(key, e.target.value)}
                    onBlur={() => onHexBlur(key)}
                    className="h-9 w-24 rounded-lg border border-forest/25 bg-white px-2 font-mono text-xs text-forestDeep"
                  />
                </div>
              </div>
              {err ? (
                <p
                  role="alert"
                  className="mt-1 flex items-center gap-1 text-[11px] text-[#B8432F]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{err}</span>
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-forest/10 pt-3">
        <p className="font-mono text-[11px] uppercase text-forestDeep/70">
          Contrast
        </p>
        {checks.map((c) => {
          const ratio = contrast(c.fg, c.bg);
          const pass = ratio >= c.min;
          const suggestion = suggestions[c.key];
          return (
            <div
              key={c.key}
              className="rounded-lg border border-forest/10 bg-creamSoft/40 p-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span>{c.label}</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    pass ? 'text-forest' : 'text-[#B8432F]'
                  }`}
                >
                  {pass ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {pass ? 'Pass' : 'Low contrast'}
                </span>
              </div>
              {!pass && !c.infoOnly ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    className="min-h-9 px-2.5 py-1 text-[11px]"
                    onClick={() =>
                      onSuggestFix(c.key, c.fixRole, c.fg, c.bg, c.min)
                    }
                  >
                    Suggest a fix
                  </Button>
                  {suggestion ? (
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px]">
                        {suggestion.hex}
                      </span>
                      <Button
                        variant="primary"
                        className="min-h-9 px-2.5 py-1 text-[11px]"
                        onClick={() =>
                          onApplyFix(c.key, suggestion.role, suggestion.hex)
                        }
                      >
                        Apply
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GradientSection({
  gradient,
  onPreview,
  onSchedule,
  onCommit,
}: {
  gradient: Tokens['gradient'];
  onPreview: (g: Tokens['gradient']) => void;
  onSchedule: (g: Tokens['gradient'], key: string) => void;
  onCommit: (g: Tokens['gradient'], key?: string) => void;
}) {
  const usedOnOptions: ReadonlyArray<{ id: GradientUsedOn; label: string }> = [
    { id: 'hero', label: 'Hero background' },
    { id: 'primaryButton', label: 'Primary buttons' },
    { id: 'header', label: 'Header' },
    { id: 'ctaBanner', label: 'CTA banner' },
  ];

  const derivedStopContrastLow =
    gradient.enabled &&
    gradient.stops.some((stop) => contrast(onColor(stop.color), stop.color) < 4.5);

  return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-center justify-between">
        <span className="font-medium">Enable gradient</span>
        <input
          type="checkbox"
          checked={gradient.enabled}
          onChange={(e) =>
            onCommit({ ...gradient, enabled: e.target.checked }, 'grad-enabled')
          }
        />
      </label>

      <div className="flex gap-1">
        {(['linear', 'radial'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={gradient.kind === kind}
            onClick={() => onCommit({ ...gradient, kind }, 'grad-kind')}
            className={`flex-1 min-h-11 rounded-lg border text-xs font-medium cursor-pointer ${
              gradient.kind === kind
                ? 'border-forest bg-forest text-cream'
                : 'border-forest/20 bg-white text-forestDeep'
            }`}
          >
            {kind === 'linear' ? 'Linear' : 'Radial'}
          </button>
        ))}
      </div>

      {gradient.kind === 'linear' ? (
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="grad-angle" className="font-medium">
              Angle
            </label>
            <input
              type="number"
              aria-label="Gradient angle number"
              min={0}
              max={360}
              step={5}
              value={gradient.angle}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 0 && n <= 360 && n % 5 === 0) {
                  onCommit({ ...gradient, angle: n }, 'grad-angle');
                }
              }}
              className="h-8 w-16 rounded border border-forest/20 bg-white px-2 font-mono text-xs"
            />
          </div>
          <input
            id="grad-angle"
            type="range"
            aria-label="Gradient angle"
            min={0}
            max={360}
            step={5}
            defaultValue={gradient.angle}
            onInput={(e) =>
              onPreview({
                ...gradient,
                angle: Number((e.target as HTMLInputElement).value),
              })
            }
            onPointerUp={(e) =>
              onCommit(
                { ...gradient, angle: Number((e.target as HTMLInputElement).value) },
                'grad-angle',
              )
            }
            onBlur={(e) =>
              onCommit(
                { ...gradient, angle: Number((e.target as HTMLInputElement).value) },
                'grad-angle',
              )
            }
            onKeyUp={(e) =>
              onCommit(
                { ...gradient, angle: Number((e.target as HTMLInputElement).value) },
                'grad-angle',
              )
            }
            className="mt-1 w-full"
          />
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium">Stops ({gradient.stops.length}/3)</span>
          <Button
            variant="secondary"
            disabled={gradient.stops.length >= 3}
            className="min-h-9 px-2.5 py-1 text-[11px]"
            onClick={() => {
              if (gradient.stops.length >= 3) return;
              const last = gradient.stops[gradient.stops.length - 1];
              const prev = gradient.stops[gradient.stops.length - 2];
              const midPos = Math.round((prev.pos + last.pos) / 2);
              const nextStops = [
                prev,
                { color: '#2F6B52', pos: midPos === prev.pos ? prev.pos + 1 : midPos },
                last,
              ];
              onCommit({ ...gradient, stops: nextStops }, 'grad-stops');
            }}
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add stop
          </Button>
        </div>

        {gradient.stops.map((stop, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-forest/15 bg-creamSoft/40 p-2 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="color"
                aria-label={`Stop ${idx + 1} colour`}
                value={stop.color}
                onInput={(e) => {
                  const nextStops = gradient.stops.map((s, i) =>
                    i === idx
                      ? { ...s, color: (e.target as HTMLInputElement).value.toUpperCase() }
                      : s,
                  );
                  onPreview({ ...gradient, stops: nextStops });
                }}
                onChange={(e) => {
                  const nextStops = gradient.stops.map((s, i) =>
                    i === idx ? { ...s, color: e.target.value.toUpperCase() } : s,
                  );
                  onCommit({ ...gradient, stops: nextStops }, `grad-stop-${idx}`);
                }}
                className="h-8 w-8 rounded border border-forest/20"
              />
              <input
                type="text"
                aria-label={`Stop ${idx + 1} hex`}
                value={stop.color}
                onChange={(e) => {
                  const norm = normalizeHex(e.target.value);
                  if (!norm) return;
                  const nextStops = gradient.stops.map((s, i) =>
                    i === idx ? { ...s, color: norm } : s,
                  );
                  onSchedule({ ...gradient, stops: nextStops }, `grad-stop-${idx}`);
                }}
                className="h-8 w-24 rounded border border-forest/20 bg-white px-2 font-mono text-xs"
              />
              <Button
                variant="ghost"
                aria-label={`Remove stop ${idx + 1}`}
                disabled={gradient.stops.length <= 2}
                className="min-h-9 px-2 py-1 text-xs"
                onClick={() => {
                  if (gradient.stops.length <= 2) return;
                  onCommit(
                    {
                      ...gradient,
                      stops: gradient.stops.filter((_, i) => i !== idx),
                    },
                    'grad-stops',
                  );
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
            <input
              type="range"
              aria-label={`Stop ${idx + 1} position`}
              min={0}
              max={100}
              value={stop.pos}
              onChange={(e) => {
                const pos = Number(e.target.value);
                const nextStops = gradient.stops.map((s, i) =>
                  i === idx ? { ...s, pos } : s,
                );
                onCommit({ ...gradient, stops: nextStops }, `grad-pos-${idx}`);
              }}
              className="w-full"
            />
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <span className="font-medium">Used on</span>
        {usedOnOptions.map((opt) => {
          const checked = gradient.usedOn.includes(opt.id);
          return (
            <label key={opt.id} className="flex min-h-9 items-center gap-2">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  const next = e.target.checked
                    ? [...gradient.usedOn, opt.id]
                    : gradient.usedOn.filter((u) => u !== opt.id);
                  onCommit({ ...gradient, usedOn: next }, 'grad-used');
                }}
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>

      <div
        className="h-12 w-full rounded-xl border border-forest/20"
        style={{ backgroundImage: deriveGradientCss(gradient) }}
        aria-label="Gradient preview"
      />

      {derivedStopContrastLow ? (
        <p className="flex items-center gap-1.5 text-[11px] text-[#B8432F]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Text contrast is below 4.5 on at least one gradient stop.</span>
        </p>
      ) : null}
    </div>
  );
}

function TypographySection({
  typography,
  onPreview,
  onCommit,
}: {
  typography: Typography;
  onPreview: (t: Typography) => void;
  onCommit: (t: Typography, key?: string) => void;
}) {
  const scale = deriveTypeScale(typography);
  const headingFonts = FONTS.filter(
    (f) => f.allowedAs === 'heading' || f.allowedAs === 'both',
  );
  const bodyFonts = FONTS.filter(
    (f) => f.allowedAs === 'body' || f.allowedAs === 'both',
  );

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="heading-font" className="mb-1 block font-medium">
          Heading font
        </label>
        <select
          id="heading-font"
          value={typography.headingFont}
          onChange={(e) =>
            onCommit({ ...typography, headingFont: e.target.value as FontId })
          }
          className="h-10 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs font-sans"
        >
          {headingFonts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="body-font" className="mb-1 block font-medium">
          Body font
        </label>
        <select
          id="body-font"
          value={typography.bodyFont}
          onChange={(e) =>
            onCommit({ ...typography, bodyFont: e.target.value as FontId })
          }
          className="h-10 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs font-sans"
        >
          {bodyFonts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex justify-between">
          <label htmlFor="base-size" className="font-medium">
            Base size
          </label>
          <span className="font-mono">{typography.baseSize}px</span>
        </div>
        <input
          id="base-size"
          type="range"
          min={14}
          max={20}
          step={1}
          defaultValue={typography.baseSize}
          onInput={(e) =>
            onPreview({
              ...typography,
              baseSize: Number((e.target as HTMLInputElement).value),
            })
          }
          onPointerUp={(e) =>
            onCommit(
              { ...typography, baseSize: Number((e.target as HTMLInputElement).value) },
              'typo-base',
            )
          }
          onBlur={(e) =>
            onCommit(
              { ...typography, baseSize: Number((e.target as HTMLInputElement).value) },
              'typo-base',
            )
          }
          onKeyUp={(e) =>
            onCommit(
              { ...typography, baseSize: Number((e.target as HTMLInputElement).value) },
              'typo-base',
            )
          }
          className="w-full"
        />
      </div>

      <div>
        <span className="mb-1 block font-medium">Scale ratio</span>
        <div className="grid grid-cols-4 gap-1">
          {([1.125, 1.2, 1.25, 1.333] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={typography.scaleRatio === r}
              onClick={() => onCommit({ ...typography, scaleRatio: r })}
              className={`min-h-10 rounded-lg border text-[11px] font-mono cursor-pointer ${
                typography.scaleRatio === r
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Heading weight</span>
        <div className="grid grid-cols-4 gap-1">
          {([500, 600, 700, 800] as const).map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={typography.headingWeight === w}
              onClick={() => onCommit({ ...typography, headingWeight: w })}
              className={`min-h-10 rounded-lg border text-[11px] font-mono cursor-pointer ${
                typography.headingWeight === w
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Line height</span>
        <div className="grid grid-cols-3 gap-1">
          {([1.4, 1.5, 1.6] as const).map((lh) => (
            <button
              key={lh}
              type="button"
              aria-pressed={typography.lineHeight === lh}
              onClick={() => onCommit({ ...typography, lineHeight: lh })}
              className={`min-h-10 rounded-lg border text-[11px] font-mono cursor-pointer ${
                typography.lineHeight === lh
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {lh}
            </button>
          ))}
        </div>
      </div>

      <label className="flex min-h-10 items-center justify-between">
        <span className="font-medium">Tight heading tracking</span>
        <input
          type="checkbox"
          checked={typography.headingTracking === 'tight'}
          onChange={(e) =>
            onCommit({
              ...typography,
              headingTracking: e.target.checked ? 'tight' : 'normal',
            })
          }
        />
      </label>

      <div className="rounded-xl border border-forest/15 bg-white p-3">
        <p
          style={{
            fontFamily: STUDIO_FONT_STACKS[typography.headingFont],
            fontWeight: typography.headingWeight,
          }}
          className="text-base"
        >
          Heading specimen
        </p>
        <p
          style={{
            fontFamily: STUDIO_FONT_STACKS[typography.bodyFont],
            lineHeight: typography.lineHeight,
          }}
          className="mt-1 text-xs text-forestDeep/80"
        >
          Body text specimen in the chosen font.
        </p>
      </div>

      <table className="w-full text-[11px] font-mono">
        <tbody>
          {Object.entries(scale).map(([k, v]) => (
            <tr key={k} className="border-t border-forest/10">
              <td className="py-1 uppercase">{k}</td>
              <td className="py-1 text-right">{v}px</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShapeSection({
  shape,
  onCommit,
}: {
  shape: Shape;
  onCommit: (s: Shape) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1 block font-medium">Corner radius</span>
        <div className="grid grid-cols-4 gap-1">
          {([0, 4, 8, 12, 16, 24, 999] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={shape.radius === r}
              onClick={() => onCommit({ ...shape, radius: r })}
              className={`flex min-h-10 items-center justify-center gap-1 rounded-lg border text-[11px] cursor-pointer ${
                shape.radius === r
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              <span
                className="h-3 w-3 border border-current"
                style={{ borderRadius: Math.min(r, 8) }}
              />
              {r === 999 ? 'Pill' : r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Border width</span>
        <div className="grid grid-cols-3 gap-1">
          {([0, 1, 2] as const).map((bw) => (
            <button
              key={bw}
              type="button"
              aria-pressed={shape.borderWidth === bw}
              onClick={() => onCommit({ ...shape, borderWidth: bw })}
              className={`min-h-10 rounded-lg border text-[11px] cursor-pointer ${
                shape.borderWidth === bw
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {bw}px
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Shadow</span>
        <div className="grid grid-cols-3 gap-1">
          {(['none', 'soft', 'medium'] as const).map((sh) => (
            <button
              key={sh}
              type="button"
              aria-pressed={shape.shadow === sh}
              onClick={() => onCommit({ ...shape, shadow: sh })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                shape.shadow === sh
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {sh}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Density</span>
        <div className="grid grid-cols-3 gap-1">
          {(['tight', 'normal', 'airy'] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={shape.density === d}
              onClick={() => onCommit({ ...shape, density: d })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                shape.density === d
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ButtonsSection({
  buttons,
  onCommit,
}: {
  buttons: Buttons;
  onCommit: (b: Buttons) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1 block font-medium">Style</span>
        <div className="grid grid-cols-3 gap-1">
          {(['solid', 'outline', 'soft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={buttons.style === st}
              onClick={() => onCommit({ ...buttons, style: st })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                buttons.style === st
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Size</span>
        <div className="grid grid-cols-3 gap-1">
          {(['sm', 'md', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              aria-pressed={buttons.size === sz}
              onClick={() => onCommit({ ...buttons, size: sz })}
              className={`min-h-10 rounded-lg border text-[11px] uppercase cursor-pointer ${
                buttons.size === sz
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <label className="flex min-h-10 items-center justify-between">
        <span className="font-medium">Uppercase</span>
        <input
          type="checkbox"
          checked={buttons.uppercase}
          onChange={(e) =>
            onCommit({ ...buttons, uppercase: e.target.checked })
          }
        />
      </label>

      <div>
        <span className="mb-1 block font-medium">Hover</span>
        <div className="grid grid-cols-3 gap-1">
          {(['darken', 'lift', 'none'] as const).map((hv) => (
            <button
              key={hv}
              type="button"
              aria-pressed={buttons.hover === hv}
              onClick={() => onCommit({ ...buttons, hover: hv })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                buttons.hover === hv
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {hv}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-forest/15 bg-white p-3">
        <p className="mb-2 font-mono text-[11px] uppercase text-forestDeep/70">
          Button lab
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="rounded-lg border border-forest bg-forest px-3 py-1.5 text-xs text-cream"
          >
            Default
          </button>
          <button
            type="button"
            className="rounded-lg border border-forest bg-forestDeep px-3 py-1.5 text-xs text-cream"
          >
            Hover
          </button>
          <button
            type="button"
            className="rounded-lg border border-forest bg-forest px-3 py-1.5 text-xs text-cream ring-2 ring-forest ring-offset-1"
          >
            Focus
          </button>
          <button
            type="button"
            disabled
            className="rounded-lg border border-forest bg-forest px-3 py-1.5 text-xs text-cream opacity-50"
          >
            Disabled
          </button>
        </div>
      </div>
    </div>
  );
}

function FormsSection({
  inputs,
  showError,
  onToggleError,
  onCommit,
}: {
  inputs: Inputs;
  showError: boolean;
  onToggleError: (v: boolean) => void;
  onCommit: (i: Inputs) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1 block font-medium">Input style</span>
        <div className="grid grid-cols-3 gap-1">
          {(['outlined', 'filled', 'underlined'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={inputs.style === st}
              onClick={() => onCommit({ ...inputs, style: st })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                inputs.style === st
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Input size</span>
        <div className="grid grid-cols-2 gap-1">
          {(['md', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              aria-pressed={inputs.size === sz}
              onClick={() => onCommit({ ...inputs, size: sz })}
              className={`min-h-10 rounded-lg border text-[11px] uppercase cursor-pointer ${
                inputs.size === sz
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-forest/15 bg-white p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase text-forestDeep/70">
            Form lab
          </p>
          <label className="flex items-center gap-1.5 text-[11px]">
            <input
              type="checkbox"
              checked={showError}
              onChange={(e) => onToggleError(e.target.checked)}
            />
            Show error state
          </label>
        </div>
        <div>
          <label className="block text-[11px] font-medium">Email</label>
          <input
            type="text"
            readOnly
            value="alex@example.com"
            className={`mt-1 w-full rounded border px-2 py-1 text-xs ${
              showError ? 'border-[#B8432F]' : 'border-forest/25'
            }`}
          />
          {showError ? (
            <p className="mt-1 text-[11px] text-[#B8432F]">
              Enter a valid email address.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function LayoutSection({
  layout,
  onCommit,
}: {
  layout: Layout;
  onCommit: (l: Layout) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="mb-1 block font-medium">Header style</span>
        <div className="grid grid-cols-3 gap-1">
          {(['plain', 'solid', 'transparent'] as const).map((hs) => (
            <button
              key={hs}
              type="button"
              aria-pressed={layout.headerStyle === hs}
              onClick={() => onCommit({ ...layout, headerStyle: hs })}
              className={`min-h-10 rounded-lg border text-[11px] capitalize cursor-pointer ${
                layout.headerStyle === hs
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {hs}
            </button>
          ))}
        </div>
      </div>

      <label className="flex min-h-10 items-center justify-between">
        <span className="font-medium">Sticky header</span>
        <input
          type="checkbox"
          checked={layout.headerSticky}
          onChange={(e) =>
            onCommit({ ...layout, headerSticky: e.target.checked })
          }
        />
      </label>

      <div>
        <span className="mb-1 block font-medium">Max width</span>
        <div className="grid grid-cols-3 gap-1">
          {([960, 1120, 1280] as const).map((mw) => (
            <button
              key={mw}
              type="button"
              aria-pressed={layout.maxWidth === mw}
              onClick={() => onCommit({ ...layout, maxWidth: mw })}
              className={`min-h-10 rounded-lg border text-[11px] font-mono cursor-pointer ${
                layout.maxWidth === mw
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {mw}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-medium">Footer columns</span>
        <div className="grid grid-cols-3 gap-1">
          {([1, 2, 3] as const).map((fc) => (
            <button
              key={fc}
              type="button"
              aria-pressed={layout.footerColumns === fc}
              onClick={() => onCommit({ ...layout, footerColumns: fc })}
              className={`min-h-10 rounded-lg border text-[11px] font-mono cursor-pointer ${
                layout.footerColumns === fc
                  ? 'border-forest bg-forest text-cream'
                  : 'border-forest/20 bg-white'
              }`}
            >
              {fc}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
