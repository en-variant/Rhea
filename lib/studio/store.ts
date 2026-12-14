import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { Analysis, Answer } from '@/lib/schemas';
import { createDefaultBlock, getMaxPerPage } from './blocks';
import {
  derivePalette,
  type DerivedTokenKey,
  type HarmonyId,
  type SchemeId,
} from './color';
import {
  generatePalette,
  type ColourHarmony,
  type ColourScheme,
} from './colour';
import { COACH_MESSAGES, FRIENDLY_BLOCKS, type StudioStep } from './copy';
import { GRADIENT_PRESET_MAP, type GradientPresetId } from './gradients';
import { newId } from './ids';
import {
  CORNERS_PRESETS,
  FONT_PAIR_MAP,
  STUDIO_LOOK_MAP,
  TEXT_SIZE_PRESETS,
  type CornersPresetId,
  type ExtendedStudioLook,
  type FontPairId,
  type LookId,
  type TextSizePresetId,
} from './looks';
import {
  BlockSchema,
  ButtonsSchema,
  ColorsSchema,
  GradientSchema,
  HexColorSchema,
  InputsSchema,
  LayoutSchema,
  ShapeSchema,
  TypographySchema,
  cleanName,
  parseDesignDoc,
  type Block,
  type BlockType,
  type ColorRole,
  type ColorSystem,
  type DesignDoc,
  type GradientStop,
  type Page,
  type PhotoRef,
  type Tokens,
} from './schema';
import { planLayout, type LayoutPlan } from './plan';
import {
  buildDocFromPlan,
  computeSeedHash,
  seedFromAnswers,
  type SeedOptions,
} from './seed';
import { cloneTokens } from './styles';
import {
  understandRequest,
  type BusinessTypeId,
  type Understanding,
} from './understand';

const COLOR_ROLE_KEYS: readonly ColorRole[] = [
  'primary',
  'secondary',
  'accent',
  'background',
  'surface',
  'text',
  'muted',
  'border',
];

function toSpecHarmony(h?: HarmonyId | ColourHarmony): ColourHarmony {
  if (h === 'lively' || h === 'complement') return 'lively';
  if (h === 'balanced' || h === 'triad') return 'balanced';
  return 'calm';
}

function toLegacyHarmony(h: ColourHarmony): HarmonyId {
  if (h === 'lively') return 'complement';
  if (h === 'balanced') return 'triad';
  return 'analogous';
}

function toSpecScheme(s?: SchemeId | ColourScheme): ColourScheme {
  return s === 'dark' ? 'dark' : 'light';
}

export const MAX_HISTORY = 50;
export const COALESCE_MS = 1000;
export const PERSIST_DEBOUNCE_MS = 500;
export const MAX_DOC_BYTES = 200 * 1024;

export type ActionResult<T = undefined> =
  | ([T] extends [undefined] ? { ok: true } : { ok: true; data: T })
  | { ok: false; reason: string };

export type TokenGroup = keyof DesignDoc['touched'];

const TOKEN_GROUP_SCHEMAS = {
  colors: ColorsSchema,
  gradient: GradientSchema,
  typography: TypographySchema,
  shape: ShapeSchema,
  buttons: ButtonsSchema,
  inputs: InputsSchema,
  layout: LayoutSchema,
} as const;

function serializedBytes(doc: DesignDoc): number {
  const json = JSON.stringify(doc);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length;
}

function uniquePageName(
  desired: string,
  existingPages: readonly Page[],
  excludePageId?: string,
): string {
  const cleaned = cleanName(desired).slice(0, 24);
  const existing = new Set(
    existingPages
      .filter((p) => p.id !== excludePageId)
      .map((p) => p.name.toLowerCase()),
  );
  if (!existing.has(cleaned.toLowerCase())) {
    return cleaned;
  }
  let suffix = 2;
  while (suffix < 100) {
    const tag = ` ${suffix}`;
    const base = cleaned.slice(0, Math.max(1, 24 - tag.length)).trimEnd();
    const candidate = `${base}${tag}`;
    if (!existing.has(candidate.toLowerCase())) {
      return candidate;
    }
    suffix += 1;
  }
  return cleaned;
}

function blockExists(doc: DesignDoc, blockId: string | null): boolean {
  if (!blockId) return false;
  return doc.pages.some((p) => p.blocks.some((b) => b.id === blockId));
}

function insertBlockInPage(
  page: Page,
  block: Block,
  afterBlockId?: string | null,
): Block[] {
  const blocks = [...page.blocks];
  if (block.type === 'header') {
    blocks.unshift(block);
    return blocks;
  }
  if (block.type === 'footer') {
    blocks.push(block);
    return blocks;
  }

  const footerIdx = blocks.findIndex((b) => b.type === 'footer');
  if (afterBlockId) {
    const idx = blocks.findIndex((b) => b.id === afterBlockId);
    if (idx !== -1) {
      const insertAt =
        footerIdx !== -1 && idx >= footerIdx ? footerIdx : idx + 1;
      blocks.splice(insertAt, 0, block);
      return blocks;
    }
  }

  if (footerIdx !== -1) {
    blocks.splice(footerIdx, 0, block);
  } else {
    blocks.push(block);
  }
  return blocks;
}

export interface StudioUiState {
  step: StudioStep;
  coachMessage: string | null;
  trying: boolean;
  openSectionId: string | null;
  pickerOpen: boolean;
  pickerAfterBlockId: string | null | undefined;
  advancedOpen: boolean;
  tourOpen: boolean;
  fullscreen: boolean;
  photoPickerSlotId: string | null;
  actionLog: Array<{ label: string; at: string }>;
}

const INITIAL_UI: StudioUiState = {
  step: 1,
  coachMessage: null,
  trying: false,
  openSectionId: null,
  pickerOpen: false,
  pickerAfterBlockId: undefined,
  advancedOpen: false,
  tourOpen: false,
  fullscreen: false,
  photoPickerSlotId: null,
  actionLog: [],
};

export interface DesignStoreState {
  doc: DesignDoc | null;
  selectedBlockId: string | null;
  history: DesignDoc[];
  future: DesignDoc[];
  lastCoalesceKey: string | null;
  lastCoalesceAt: number;
  skippedSocketTopics: string[];
  answersChanged: boolean;
  storageTooLarge: boolean;
  lastActionSeq: number;
  ui: StudioUiState;

  setStep: (step: StudioStep) => void;
  setCoachMessage: (msg: string | null) => void;
  setTrying: (trying: boolean) => void;
  setOpenSectionId: (id: string | null) => void;
  setPickerOpen: (open: boolean, afterBlockId?: string | null) => void;
  setAdvancedOpen: (open: boolean) => void;
  setTourOpen: (open: boolean) => void;
  setFullscreen: (fullscreen: boolean) => void;
  setPhotoPickerSlotId: (slotId: string | null) => void;
  setSlotPhoto: (slotId: string, photo: PhotoRef | null) => ActionResult;
  setSlotPhotos: (photos: PhotoRef[]) => ActionResult;
  markPhotoTracked: (photoId: string) => void;
  setIncludeReferencePhotos: (include: boolean) => ActionResult;

  applyLook: (lookId: LookId) => ActionResult;
  applyExtendedLook: (look: ExtendedStudioLook) => ActionResult;
  applyMainColour: (hex: string, harmony?: HarmonyId | ColourHarmony) => ActionResult;
  applyHarmony: (harmony: HarmonyId | ColourHarmony) => ActionResult;
  applyScheme: (scheme: SchemeId) => ActionResult;
  applyLinkGradient: (linkGradient: boolean) => ActionResult;
  applySuggestedMatch: (harmony: HarmonyId, scheme: SchemeId) => ActionResult;
  setManualToken: (token: DerivedTokenKey, hex: string) => ActionResult;
  resetManualToken: (token: DerivedTokenKey) => ActionResult;
  resetAllManualTokens: () => ActionResult;
  applyFontPair: (pairId: FontPairId) => ActionResult;
  applyTextSize: (size: TextSizePresetId) => ActionResult;
  applyCorners: (corners: CornersPresetId) => ActionResult;
  applyBlend: (presetId: GradientPresetId | null) => ActionResult;
  applyCustomBlend: (stops: GradientStop[]) => ActionResult;
  applyToAllPages: (
    blockType: 'header' | 'footer',
    patch: { variant?: string; props?: Record<string, unknown> },
  ) => ActionResult;

  ensureSeeded: (
    analysis: Analysis | null,
    answers: Answer[],
    options?: SeedOptions,
  ) => { status: 'created' | 'unchanged' | 'stale' };
  applyNewSuggestions: (
    analysis: Analysis | null,
    answers: Answer[],
    options?: SeedOptions,
  ) => ActionResult;
  resetToAnswers: (
    analysis: Analysis | null,
    answers: Answer[],
    options?: SeedOptions,
  ) => ActionResult;
  replanBusinessType: (
    businessType: BusinessTypeId,
    analysis: Analysis | null,
    answers: Answer[],
    options?: SeedOptions,
  ) => ActionResult;
  applyAiPlan: (
    aiPlan: LayoutPlan,
    analysis: Analysis | null,
    answers: Answer[],
    options?: SeedOptions,
  ) => ActionResult;
  addPlannedSection: (sectionKey: BlockType, reason?: string) => ActionResult;
  acceptAllPlanSuggestions: () => ActionResult;
  removeAllPlanSuggestions: () => ActionResult;
  removePlanBlock: (pageName: string, sectionKey: string) => ActionResult;
  startFromBlankPage: (siteName?: string) => ActionResult;

  addBlock: (
    pageId: string,
    blockOrType: BlockType | Block,
    afterBlockId?: string | null,
  ) => ActionResult<Block>;
  removeBlock: (pageId: string, blockId: string) => ActionResult;
  moveBlock: (
    pageId: string,
    blockId: string,
    direction: 'up' | 'down',
  ) => ActionResult;
  duplicateBlock: (pageId: string, blockId: string) => ActionResult<Block>;
  updateBlockProps: (
    pageId: string,
    blockId: string,
    patch: Record<string, unknown>,
    coalesceKey?: string,
  ) => ActionResult;
  setVariant: (pageId: string, blockId: string, variant: string) => ActionResult;

  fillSocket: (socketId: string, blockType: BlockType) => ActionResult<Block>;
  skipSocket: (socketId: string) => ActionResult;

  setTokenGroup: <K extends TokenGroup>(
    group: K,
    value: Tokens[K],
    coalesceKey?: string,
  ) => ActionResult;
  applyStylePreset: (tokens: Tokens) => ActionResult;

  addPage: (name?: string) => ActionResult<Page>;
  addPageFromTemplate: (name: string, sections: BlockType[]) => ActionResult<Page>;
  renamePage: (pageId: string, name: string) => ActionResult;
  duplicatePage: (pageId: string) => ActionResult<Page>;
  movePage: (pageId: string, direction: 'left' | 'right') => ActionResult;
  deletePage: (pageId: string) => ActionResult;
  setActivePage: (pageId: string) => ActionResult;

  selectBlock: (blockId: string | null) => void;
  ignoreMismatch: (topicId: string, kind: string) => ActionResult;

  undo: () => boolean;
  redo: () => boolean;
  saveDesign: () => ActionResult<DesignDoc>;
  clearAll: () => void;
}

const memoryFallback = new Map<string, string>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let onTooLargeCallback: ((tooLarge: boolean) => void) | null = null;

function writeToLocalStorage(name: string, value: string): void {
  const bytes =
    typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(value).length
      : value.length;
  if (bytes > MAX_DOC_BYTES) {
    onTooLargeCallback?.(true);
    return;
  }
  onTooLargeCallback?.(false);
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(name, value);
  } else {
    memoryFallback.set(name, value);
  }
}

export function flushDesignPersist(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
}

const debouncedStateStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(name);
    }
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name, value) => {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      writeToLocalStorage(name, value);
    }, PERSIST_DEBOUNCE_MS);
  },
  removeItem: (name) => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(name);
    } else {
      memoryFallback.delete(name);
    }
  },
};

export const useDesignStore = create<DesignStoreState>()(
  persist(
    (set, get) => {
      onTooLargeCallback = (tooLarge) => {
        if (get().storageTooLarge !== tooLarge) {
          set({ storageTooLarge: tooLarge });
        }
      };

      const commitDoc = (
        nextDoc: DesignDoc,
        options: {
          coalesceKey?: string;
          selectedBlockId?: string | null;
          recordHistory?: boolean;
          coachMessage?: string;
          logLabel?: string;
        } = {},
      ): ActionResult => {
        if (serializedBytes(nextDoc) > MAX_DOC_BYTES) {
          set({ storageTooLarge: true });
          return {
            ok: false,
            reason: 'Design is too large to save. Remove a piece.',
          };
        }

        const state = get();
        const now = Date.now();
        const recordHistory = options.recordHistory !== false;
        let nextHistory = state.history;
        let nextCoalesceKey = options.coalesceKey ?? null;
        let nextCoalesceAt = now;

        if (recordHistory && state.doc) {
          const shouldCoalesce =
            options.coalesceKey != null &&
            options.coalesceKey === state.lastCoalesceKey &&
            now - state.lastCoalesceAt <= COALESCE_MS;

          if (!shouldCoalesce) {
            nextHistory = [...state.history, state.doc].slice(-MAX_HISTORY);
          } else {
            nextCoalesceKey = state.lastCoalesceKey;
            nextCoalesceAt = state.lastCoalesceAt;
          }
        }

        const nextLog = options.logLabel
          ? [
              ...state.ui.actionLog,
              { label: options.logLabel, at: new Date().toISOString() },
            ].slice(-8)
          : state.ui.actionLog;

        set({
          doc: nextDoc,
          history: nextHistory,
          future: recordHistory ? [] : state.future,
          lastCoalesceKey: nextCoalesceKey,
          lastCoalesceAt: nextCoalesceAt,
          storageTooLarge: false,
          lastActionSeq: state.lastActionSeq + 1,
          ui: {
            ...state.ui,
            actionLog: nextLog,
            ...(options.coachMessage !== undefined
              ? { coachMessage: options.coachMessage }
              : {}),
          },
          ...(options.selectedBlockId !== undefined
            ? { selectedBlockId: options.selectedBlockId }
            : {}),
        });
        return { ok: true };
      };

      return {
        doc: null,
        selectedBlockId: null,
        history: [],
        future: [],
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
        skippedSocketTopics: [],
        answersChanged: false,
        storageTooLarge: false,
        lastActionSeq: 0,
        ui: { ...INITIAL_UI },

        setStep: (step) =>
          set((s) => ({
            ui: {
              ...s.ui,
              step,
              coachMessage: null,
              trying: false,
              openSectionId: null,
              pickerOpen: false,
              fullscreen: step === 2 ? s.ui.fullscreen : false,
            },
          })),
        setCoachMessage: (coachMessage) =>
          set((s) => ({ ui: { ...s.ui, coachMessage } })),
        setTrying: (trying) =>
          set((s) => ({ ui: { ...s.ui, trying, openSectionId: null } })),
        setOpenSectionId: (openSectionId) =>
          set((s) => ({ ui: { ...s.ui, openSectionId } })),
        setPickerOpen: (pickerOpen, pickerAfterBlockId) =>
          set((s) => ({
            ui: { ...s.ui, pickerOpen, pickerAfterBlockId },
          })),
        setAdvancedOpen: (advancedOpen) =>
          set((s) => ({ ui: { ...s.ui, advancedOpen } })),
        setTourOpen: (tourOpen) =>
          set((s) => ({ ui: { ...s.ui, tourOpen } })),
        setFullscreen: (fullscreen) =>
          set((s) => ({ ui: { ...s.ui, fullscreen } })),
        setPhotoPickerSlotId: (photoPickerSlotId) =>
          set((s) => ({ ui: { ...s.ui, photoPickerSlotId } })),

        setSlotPhoto: (slotId, photo) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const existing = state.doc.photos ?? [];
          const filtered = existing.filter((p) => p.slotId !== slotId);
          const nextPhotos = photo ? [...filtered, photo].slice(0, 40) : filtered;
          return commitDoc({ ...state.doc, photos: nextPhotos });
        },

        setSlotPhotos: (photos) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const nextPhotos = photos.slice(0, 40);
          return commitDoc({ ...state.doc, photos: nextPhotos });
        },

        markPhotoTracked: (photoId) => {
          set((s) => {
            if (!s.doc?.photos) return s;
            return {
              doc: {
                ...s.doc,
                photos: s.doc.photos.map((p) =>
                  p.id === photoId ? { ...p, tracked: true } : p,
                ),
              },
            };
          });
        },

        setIncludeReferencePhotos: (include) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          return commitDoc({
            ...state.doc,
            includeReferencePhotos: include,
          });
        },

        applyLook: (lookId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const look = STUDIO_LOOK_MAP[lookId];
          if (!look) return { ok: false, reason: 'Look not found.' };

          const defaults: Record<
            LookId,
            { harmony: HarmonyId; specHarmony: ColourHarmony; scheme: SchemeId }
          > = {
            cleanMinimal: { harmony: 'analogous', specHarmony: 'calm', scheme: 'light' },
            boldExpressive: { harmony: 'complement', specHarmony: 'lively', scheme: 'light' },
            warmFriendly: { harmony: 'analogous', specHarmony: 'calm', scheme: 'soft' },
            calmProfessional: { harmony: 'triad', specHarmony: 'balanced', scheme: 'light' },
          };
          const prevCs = state.doc.colorSystem;
          const prevManual = state.doc.tokens.manual ?? [];
          const linkGrad = state.doc.tokens.link?.gradient ?? prevCs?.linkGradient ?? true;
          const nextCs: ColorSystem = {
            look: lookId,
            mainSource: prevCs?.mainSource === 'client' ? 'client' : 'look',
            harmony: defaults[lookId].harmony,
            scheme: defaults[lookId].scheme,
            manual: prevCs?.manual ?? [],
            linkGradient: linkGrad,
          };

          let cloned = cloneTokens(look.tokens);
          cloned.harmony = defaults[lookId].specHarmony;
          cloned.scheme = 'light';
          cloned.manual = [...prevManual];
          cloned.link = { gradient: linkGrad };

          if (nextCs.mainSource === 'client') {
            const generated = generatePalette(
              state.doc.tokens.colors.primary,
              defaults[lookId].specHarmony,
              'light',
            );
            const mergedColors = { ...generated.colors };
            for (const role of prevManual) {
              mergedColors[role] = state.doc.tokens.colors[role];
            }
            cloned = {
              ...cloned,
              colors: mergedColors,
              gradient: linkGrad
                ? {
                    ...cloned.gradient,
                    kind: 'linear',
                    stops: generated.gradientStops.map((s) => ({ ...s })),
                  }
                : cloned.gradient,
            };
          }

          let nextPages = state.doc.pages;
          if (!cloned.gradient.enabled) {
            nextPages = state.doc.pages.map((p) => ({
              ...p,
              blocks: p.blocks.map((b) =>
                b.props.background === 'gradient'
                  ? ({ ...b, props: { ...b.props, background: 'default' } } as Block)
                  : b,
              ),
            }));
          }
          return commitDoc(
            {
              ...state.doc,
              tokens: cloned,
              colorSystem: nextCs,
              touched: {
                colors: true,
                gradient: true,
                typography: true,
                shape: true,
                buttons: true,
                inputs: true,
                layout: true,
              },
              pages: nextPages,
            },
            {
              coachMessage: COACH_MESSAGES.lookChanged(look.name),
              logLabel: `Applied look: ${look.name}`,
            },
          );
        },

        applyExtendedLook: (look) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };

          const harmony: HarmonyId =
            look.baseLookId === 'boldExpressive'
              ? 'complement'
              : look.baseLookId === 'calmProfessional'
                ? 'triad'
                : 'analogous';
          const scheme: SchemeId = look.scheme ?? 'light';
          const cloned = cloneTokens(look.tokens);
          cloned.harmony = toSpecHarmony(harmony);
          cloned.scheme = toSpecScheme(scheme);
          cloned.manual = [];
          cloned.link = { gradient: true };
          const nextCs: ColorSystem = {
            look: look.baseLookId,
            mainSource: 'look',
            harmony,
            scheme,
            manual: [],
            linkGradient: true,
          };
          let nextPages = state.doc.pages;
          if (!cloned.gradient.enabled) {
            nextPages = state.doc.pages.map((page) => ({
              ...page,
              blocks: page.blocks.map((block) =>
                block.props.background === 'gradient'
                  ? ({ ...block, props: { ...block.props, background: 'default' } } as Block)
                  : block,
              ),
            }));
          }

          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: cloned,
              touched: {
                ...state.doc.touched,
                colors: true,
                gradient: true,
                typography: true,
                shape: true,
                buttons: true,
                inputs: true,
                layout: true,
              },
              pages: nextPages,
            },
            {
              coachMessage: COACH_MESSAGES.lookChanged(look.name),
              logLabel: `Applied look: ${look.name}`,
            },
          );
        },

        applyMainColour: (hex, harmonyArg) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const parsed = HexColorSchema.safeParse(hex);
          if (!parsed.success) {
            return { ok: false, reason: 'Invalid hex colour.' };
          }
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'analogous',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const specHarmony = harmonyArg
            ? toSpecHarmony(harmonyArg)
            : (state.doc.tokens.harmony ?? toSpecHarmony(prevCs.harmony));
          const specScheme =
            state.doc.tokens.scheme ?? toSpecScheme(prevCs.scheme);
          const manualRoles: ColorRole[] =
            state.doc.tokens.manual ??
            (prevCs.manual.filter((m) =>
              (COLOR_ROLE_KEYS as readonly string[]).includes(m.token),
            ).map((m) => m.token as ColorRole));
          const linkGrad =
            state.doc.tokens.link?.gradient ?? prevCs.linkGradient ?? true;

          const generated = generatePalette(parsed.data, specHarmony, specScheme);
          const nextColors = { ...generated.colors };
          for (const role of manualRoles) {
            if (role !== 'primary') {
              nextColors[role] = state.doc.tokens.colors[role];
            }
          }

          const nextCs: ColorSystem = {
            ...prevCs,
            mainSource: 'client',
            harmony: toLegacyHarmony(specHarmony),
            scheme: specScheme,
            linkGradient: linkGrad,
          };

          const prevStops = state.doc.tokens.gradient.stops;
          const nextStops = linkGrad
            ? generated.gradientStops.map((s) => ({ ...s }))
            : prevStops;
          const stopsChanged =
            linkGrad &&
            (prevStops.length !== nextStops.length ||
              prevStops.some(
                (s, i) =>
                  s.color !== nextStops[i]?.color || s.pos !== nextStops[i]?.pos,
              ));

          const nextGradient = linkGrad
            ? {
                ...state.doc.tokens.gradient,
                stops: nextStops,
              }
            : state.doc.tokens.gradient;

          const nextDoc: DesignDoc = {
            ...state.doc,
            colorSystem: nextCs,
            tokens: {
              ...state.doc.tokens,
              colors: nextColors,
              gradient: nextGradient,
              harmony: specHarmony,
              scheme: specScheme,
              manual: manualRoles,
              link: { gradient: linkGrad },
            },
            touched: {
              ...state.doc.touched,
              colors: true,
              ...(stopsChanged ? { gradient: true } : {}),
            },
          };
          return commitDoc(nextDoc, {
            coachMessage: COACH_MESSAGES.colourChanged(parsed.data),
            logLabel: `Main colour: ${parsed.data}`,
          });
        },

        applyHarmony: (harmony) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const specHarmony = toSpecHarmony(harmony);
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'analogous',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const specScheme =
            state.doc.tokens.scheme ?? toSpecScheme(prevCs.scheme);
          const manualRoles: ColorRole[] = state.doc.tokens.manual ?? [];
          const linkGrad =
            state.doc.tokens.link?.gradient ?? prevCs.linkGradient ?? true;
          const generated = generatePalette(
            state.doc.tokens.colors.primary,
            specHarmony,
            specScheme,
          );
          const nextColors = { ...generated.colors };
          for (const role of manualRoles) {
            nextColors[role] = state.doc.tokens.colors[role];
          }
          const nextCs: ColorSystem = {
            ...prevCs,
            harmony: toLegacyHarmony(specHarmony),
          };
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: nextColors,
                harmony: specHarmony,
                scheme: specScheme,
                manual: manualRoles,
                link: { gradient: linkGrad },
                ...(linkGrad
                  ? {
                      gradient: {
                        ...state.doc.tokens.gradient,
                        stops: generated.gradientStops.map((s) => ({ ...s })),
                      },
                    }
                  : {}),
              },
              touched: { ...state.doc.touched, colors: true },
            },
            { logLabel: `Harmony: ${specHarmony}` },
          );
        },

        applyScheme: (scheme) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'mono',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const nextCs: ColorSystem = { ...prevCs, scheme };
          const derived = derivePalette({
            main: state.doc.tokens.colors.primary,
            harmony: nextCs.harmony,
            scheme: nextCs.scheme,
            lookAccent: state.doc.tokens.colors.accent,
            linkGradient: nextCs.linkGradient,
            manual: nextCs.manual,
          });
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: {
                  primary: derived.primary,
                  secondary: derived.secondary,
                  accent: derived.accent,
                  background: derived.bg,
                  surface: derived.surface,
                  text: derived.text,
                  muted: derived.textMuted,
                  border: derived.border,
                },
              },
              touched: { ...state.doc.touched, colors: true },
            },
            { logLabel: `Background style: ${scheme}` },
          );
        },

        applyLinkGradient: (linkGradient) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'mono',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const nextCs: ColorSystem = { ...prevCs, linkGradient };
          return commitDoc(
            { ...state.doc, colorSystem: nextCs },
            { logLabel: `Hero follows main colour: ${linkGradient}` },
          );
        },

        applySuggestedMatch: (harmony, scheme) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'mono',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const nextCs: ColorSystem = { ...prevCs, harmony, scheme };
          const derived = derivePalette({
            main: state.doc.tokens.colors.primary,
            harmony: nextCs.harmony,
            scheme: nextCs.scheme,
            lookAccent: state.doc.tokens.colors.accent,
            linkGradient: nextCs.linkGradient,
            manual: nextCs.manual,
          });
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: {
                  primary: derived.primary,
                  secondary: derived.secondary,
                  accent: derived.accent,
                  background: derived.bg,
                  surface: derived.surface,
                  text: derived.text,
                  muted: derived.textMuted,
                  border: derived.border,
                },
              },
              touched: { ...state.doc.touched, colors: true },
            },
            {
              coachMessage: `Suggested match applied (${harmony}, ${scheme}).`,
              logLabel: `Suggested match: ${harmony}/${scheme}`,
            },
          );
        },

        setManualToken: (token, hex) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const parsed = HexColorSchema.safeParse(hex);
          if (!parsed.success) return { ok: false, reason: 'Invalid hex colour.' };
          const prevCs: ColorSystem = state.doc.colorSystem ?? {
            look: 'cleanMinimal',
            mainSource: 'look',
            harmony: 'mono',
            scheme: 'light',
            manual: [],
            linkGradient: true,
          };
          const nextManual = [
            ...prevCs.manual.filter((m) => m.token !== token),
            { token, hex: parsed.data },
          ];
          const nextCs: ColorSystem = { ...prevCs, manual: nextManual };
          const derived = derivePalette({
            main: state.doc.tokens.colors.primary,
            harmony: nextCs.harmony,
            scheme: nextCs.scheme,
            lookAccent: state.doc.tokens.colors.accent,
            linkGradient: nextCs.linkGradient,
            manual: nextCs.manual,
          });
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: {
                  primary: derived.primary,
                  secondary: derived.secondary,
                  accent: derived.accent,
                  background: derived.bg,
                  surface: derived.surface,
                  text: derived.text,
                  muted: derived.textMuted,
                  border: derived.border,
                },
              },
              touched: { ...state.doc.touched, colors: true },
            },
            { logLabel: `Manual ${token}: ${parsed.data}` },
          );
        },

        resetManualToken: (token) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const prevCs = state.doc.colorSystem;
          if (!prevCs) return { ok: true };
          const nextCs: ColorSystem = {
            ...prevCs,
            manual: prevCs.manual.filter((m) => m.token !== token),
          };
          const derived = derivePalette({
            main: state.doc.tokens.colors.primary,
            harmony: nextCs.harmony,
            scheme: nextCs.scheme,
            lookAccent: state.doc.tokens.colors.accent,
            linkGradient: nextCs.linkGradient,
            manual: nextCs.manual,
          });
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: {
                  primary: derived.primary,
                  secondary: derived.secondary,
                  accent: derived.accent,
                  background: derived.bg,
                  surface: derived.surface,
                  text: derived.text,
                  muted: derived.textMuted,
                  border: derived.border,
                },
              },
            },
            { logLabel: `Reset ${token}` },
          );
        },

        resetAllManualTokens: () => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const prevCs = state.doc.colorSystem;
          const specHarmony =
            state.doc.tokens.harmony ?? toSpecHarmony(prevCs?.harmony);
          const specScheme =
            state.doc.tokens.scheme ?? toSpecScheme(prevCs?.scheme);
          const generated = generatePalette(
            state.doc.tokens.colors.primary,
            specHarmony,
            specScheme,
          );
          const nextCs: ColorSystem = {
            look: prevCs?.look ?? 'cleanMinimal',
            mainSource: prevCs?.mainSource ?? 'client',
            harmony: toLegacyHarmony(specHarmony),
            scheme: specScheme,
            manual: [],
            linkGradient: true,
          };
          return commitDoc(
            {
              ...state.doc,
              colorSystem: nextCs,
              tokens: {
                ...state.doc.tokens,
                colors: generated.colors,
                gradient: {
                  ...state.doc.tokens.gradient,
                  stops: generated.gradientStops.map((s) => ({ ...s })),
                },
                harmony: specHarmony,
                scheme: specScheme,
                manual: [],
                link: { gradient: true },
              },
            },
            { logLabel: 'Reset to matching colours' },
          );
        },

        applyFontPair: (pairId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pair = FONT_PAIR_MAP[pairId];
          if (!pair) return { ok: false, reason: 'Font pairing not found.' };
          const nextDoc: DesignDoc = {
            ...state.doc,
            tokens: {
              ...state.doc.tokens,
              typography: {
                ...state.doc.tokens.typography,
                headingFont: pair.headingFont,
                bodyFont: pair.bodyFont,
              },
            },
            touched: { ...state.doc.touched, typography: true },
          };
          return commitDoc(nextDoc, {
            coachMessage: COACH_MESSAGES.fontsChanged(pair.name),
            logLabel: `Fonts: ${pair.name}`,
          });
        },

        applyTextSize: (sizeId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const preset = TEXT_SIZE_PRESETS.find((p) => p.id === sizeId);
          if (!preset) return { ok: false, reason: 'Text size not found.' };
          const nextDoc: DesignDoc = {
            ...state.doc,
            tokens: {
              ...state.doc.tokens,
              typography: {
                ...state.doc.tokens.typography,
                baseSize: preset.baseSize,
              },
            },
            touched: { ...state.doc.touched, typography: true },
          };
          return commitDoc(nextDoc, {
            coachMessage: COACH_MESSAGES.textSizeChanged(preset.label),
            logLabel: `Text size: ${preset.label}`,
          });
        },

        applyCorners: (cornersId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const preset = CORNERS_PRESETS.find((p) => p.id === cornersId);
          if (!preset) return { ok: false, reason: 'Corners preset not found.' };
          const nextDoc: DesignDoc = {
            ...state.doc,
            tokens: {
              ...state.doc.tokens,
              shape: {
                ...state.doc.tokens.shape,
                radius: preset.radius,
              },
            },
            touched: { ...state.doc.touched, shape: true },
          };
          return commitDoc(nextDoc, {
            coachMessage: COACH_MESSAGES.cornersChanged(preset.label),
            logLabel: `Corners: ${preset.label}`,
          });
        },

        applyBlend: (presetId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (presetId === null) {
            const nextPages = state.doc.pages.map((p) => ({
              ...p,
              blocks: p.blocks.map((b) =>
                b.props.background === 'gradient'
                  ? ({ ...b, props: { ...b.props, background: 'default' } } as Block)
                  : b,
              ),
            }));
            return commitDoc(
              {
                ...state.doc,
                tokens: {
                  ...state.doc.tokens,
                gradient: { ...state.doc.tokens.gradient, enabled: false },
                },
                ...(state.doc.colorSystem
                  ? {
                      colorSystem: {
                        ...state.doc.colorSystem,
                        linkGradient: true,
                      },
                    }
                  : {}),
                touched: { ...state.doc.touched, gradient: true },
                pages: nextPages,
              },
              {
                coachMessage: COACH_MESSAGES.blendChanged(null),
                logLabel: 'Colour blend off',
              },
            );
          }
          const preset = GRADIENT_PRESET_MAP[presetId];
          if (!preset) return { ok: false, reason: 'Blend preset not found.' };
          return commitDoc(
            {
              ...state.doc,
              tokens: {
                ...state.doc.tokens,
                gradient: {
                  enabled: true,
                  kind: preset.kind,
                  angle: preset.angle,
                  stops: preset.stops.map((s) => ({ ...s })),
                  usedOn: ['hero', 'primaryButton'],
                },
              },
              ...(state.doc.colorSystem
                ? {
                    colorSystem: {
                      ...state.doc.colorSystem,
                      linkGradient: false,
                    },
                  }
                : {}),
              touched: { ...state.doc.touched, gradient: true },
            },
            {
              coachMessage: COACH_MESSAGES.blendChanged(preset.name),
              logLabel: `Colour blend: ${preset.name}`,
            },
          );
        },

        applyCustomBlend: (stops) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const gradient = GradientSchema.safeParse({
            enabled: true,
            kind: 'linear',
            angle: 110,
            stops,
            usedOn: ['hero', 'primaryButton'],
          });
          if (!gradient.success) {
            return { ok: false, reason: 'Invalid custom colour blend.' };
          }
          return commitDoc(
            {
              ...state.doc,
              tokens: {
                ...state.doc.tokens,
                gradient: gradient.data,
              },
              ...(state.doc.colorSystem
                ? {
                    colorSystem: {
                      ...state.doc.colorSystem,
                      linkGradient: false,
                    },
                  }
                : {}),
              touched: { ...state.doc.touched, gradient: true },
            },
            {
              coachMessage: COACH_MESSAGES.blendChanged('Custom blend'),
              logLabel: 'Colour blend: Custom blend',
            },
          );
        },

        applyToAllPages: (blockType, patch) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };

          const nextPages: Page[] = [];
          for (const page of state.doc.pages) {
            const nextBlocks: Block[] = [];
            for (const block of page.blocks) {
              if (block.type !== blockType) {
                nextBlocks.push(block);
                continue;
              }
              const nextVariant = patch.variant ?? block.variant;
              const nextProps: Record<string, unknown> = {
                ...block.props,
                ...(patch.props ?? {}),
              };
              if (
                block.type === 'header' &&
                nextVariant === 'withButton' &&
                !nextProps.ctaLabel
              ) {
                nextProps.ctaLabel = 'Get started';
              }
              const parsed = BlockSchema.safeParse({
                ...block,
                variant: nextVariant,
                props: nextProps,
              });
              if (!parsed.success) {
                return {
                  ok: false,
                  reason: parsed.error.issues[0]?.message ?? 'Invalid section update.',
                };
              }
              nextBlocks.push(parsed.data);
            }
            nextPages.push({ ...page, blocks: nextBlocks });
          }

          const friendly = FRIENDLY_BLOCKS[blockType].name;
          return commitDoc(
            { ...state.doc, pages: nextPages },
            {
              coachMessage: COACH_MESSAGES.allPagesUpdated(friendly),
              logLabel: `Updated ${friendly} on all pages`,
            },
          );
        },

        ensureSeeded: (analysis, answers, options) => {
          const current = get().doc;
          const nextHash = computeSeedHash(analysis, answers);
          const hasEditedBlocks = Boolean(
            current?.pages.some((p) => p.blocks.some((b) => b.touched)),
          );
          const needsRequestPlan = Boolean(
            options?.requestText?.trim() && !current?.plan,
          );
          if (
            !current ||
            (!current.savedAt &&
              !hasEditedBlocks &&
              (current.seed.hash !== nextHash || needsRequestPlan))
          ) {
            const seeded = seedFromAnswers(analysis, answers, options);
            set((s) => ({
              doc: seeded,
              selectedBlockId: null,
              history: [],
              future: [],
              answersChanged: false,
              ui: {
                ...s.ui,
                step: options?.requestText?.trim() ? 0 : s.ui.step,
              },
            }));
            return { status: 'created' };
          }
          if (current.seed.hash === nextHash) {
            if (get().answersChanged) set({ answersChanged: false });
            return { status: 'unchanged' };
          }
          set({ answersChanged: true });
          return { status: 'stale' };
        },

        applyNewSuggestions: (analysis, answers, options) => {
          const state = get();
          if (!state.doc) {
            const seeded = seedFromAnswers(analysis, answers, options);
            set({ doc: seeded, answersChanged: false });
            return { ok: true };
          }

          const fresh = seedFromAnswers(analysis, answers, options);
          const current = state.doc;

          // Update untouched token groups only
          const nextTokens: Tokens = cloneTokens(current.tokens);
          (Object.keys(current.touched) as TokenGroup[]).forEach((group) => {
            if (!current.touched[group]) {
              (nextTokens as Record<TokenGroup, Tokens[TokenGroup]>)[group] =
                fresh.tokens[group];
            }
          });

          // Merge new sockets that are not skipped, not already present, and not already fulfilled
          const existingSocketTopics = new Set(current.sockets.map((s) => s.topicId));
          const fulfilledTopics = new Set(
            current.pages.flatMap((p) =>
              p.blocks.map((b) => b.fromTopicId).filter((id): id is string => Boolean(id)),
            ),
          );
          const skipped = new Set(state.skippedSocketTopics);

          const fallbackPage = current.pages[0];
          const newSockets = fresh.sockets
            .filter(
              (s) =>
                !existingSocketTopics.has(s.topicId) &&
                !fulfilledTopics.has(s.topicId) &&
                !skipped.has(s.topicId),
            )
            .map((s) => {
              const targetPage =
                current.pages.find((p) => p.id === s.pageId) ?? fallbackPage;
              const afterExists =
                s.afterBlockId &&
                targetPage.blocks.some((b) => b.id === s.afterBlockId);
              return {
                ...s,
                pageId: targetPage.id,
                afterBlockId: afterExists ? s.afterBlockId : null,
              };
            });

          const mergedSockets = [...current.sockets, ...newSockets].slice(0, 20);
          const existingNotes = new Set(current.seed.notes);
          const mergedNotes = [
            ...current.seed.notes,
            ...fresh.seed.notes.filter((n) => !existingNotes.has(n)),
          ].slice(0, 30);

          const nextDoc: DesignDoc = {
            ...current,
            seed: {
              hash: fresh.seed.hash,
              at: fresh.seed.at,
              notes: mergedNotes,
            },
            tokens: nextTokens,
            sockets: mergedSockets,
          };

          const res = commitDoc(nextDoc);
          if (res.ok) set({ answersChanged: false });
          return res;
        },

        resetToAnswers: (analysis, answers, options) => {
          const fresh = seedFromAnswers(analysis, answers, options);
          const res = commitDoc(fresh, { selectedBlockId: null });
          if (res.ok) {
            set({ answersChanged: false, skippedSocketTopics: [] });
          }
          return res;
        },

        replanBusinessType: (businessType, analysis, answers, options) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const understanding = understandRequest(
            options?.requestText ?? '',
            analysis,
            answers,
            { clientBusinessType: businessType },
          );
          const plan = planLayout(understanding, analysis, answers, {
            requestText: options?.requestText,
          });
          const rebuilt = buildDocFromPlan(understanding, plan, analysis, answers, options);

          // Preserve touched token groups
          const nextTokens: Tokens = {
            colors: current.touched.colors ? current.tokens.colors : rebuilt.tokens.colors,
            gradient: current.touched.gradient ? current.tokens.gradient : rebuilt.tokens.gradient,
            typography: current.touched.typography ? current.tokens.typography : rebuilt.tokens.typography,
            shape: current.touched.shape ? current.tokens.shape : rebuilt.tokens.shape,
            buttons: current.touched.buttons ? current.tokens.buttons : rebuilt.tokens.buttons,
            inputs: current.touched.inputs ? current.tokens.inputs : rebuilt.tokens.inputs,
            layout: current.touched.layout ? current.tokens.layout : rebuilt.tokens.layout,
          };

          // Preserve touched, explicit, answered, and starter blocks; replace untouched suggested blocks
          const preservedByPage = new Map<string, Block[]>();
          for (const page of current.pages) {
            const keep = page.blocks.filter(
              (b) =>
                b.touched ||
                b.starter ||
                b.planLevel === 'explicit' ||
                b.planLevel === 'answered',
            );
            preservedByPage.set(page.name, keep);
          }

          const nextPages: Page[] = rebuilt.pages.map((p) => {
            const kept = preservedByPage.get(p.name) ?? [];
            if (kept.length === 0) return p;
            const merged = [...kept];
            for (const b of p.blocks) {
              if (b.starter) continue;
              if (!merged.some((k) => k.type === b.type)) {
                const footerIdx = merged.findIndex((m) => m.type === 'footer');
                if (footerIdx >= 0) merged.splice(footerIdx, 0, b);
                else merged.push(b);
              }
            }
            return { ...p, blocks: merged.slice(0, 24) };
          });

          const nextDoc: DesignDoc = {
            ...current,
            tokens: nextTokens,
            colorSystem: current.touched.colors ? current.colorSystem : rebuilt.colorSystem,
            plan: { understanding, plan },
            pages: nextPages,
            activePageId: nextPages[0]?.id ?? current.activePageId,
          };
          return commitDoc(nextDoc);
        },

        applyAiPlan: (aiPlan, analysis, answers, options) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const prevPlanWrap = current.plan as
            | { understanding?: Understanding; plan?: LayoutPlan }
            | null
            | undefined;
          const baseUnderstanding =
            prevPlanWrap?.understanding ??
            understandRequest(options?.requestText ?? '', analysis, answers);
          const understanding: Understanding = {
            ...baseUnderstanding,
            businessType:
              aiPlan.type !== baseUnderstanding.businessType.id
                ? {
                    ...baseUnderstanding.businessType,
                    id: aiPlan.type,
                    source: 'ai',
                  }
                : baseUnderstanding.businessType,
          };

          const rebuilt = buildDocFromPlan(
            understanding,
            aiPlan,
            analysis,
            answers,
            options,
          );

          const nextTokens: Tokens = {
            colors: current.touched.colors ? current.tokens.colors : rebuilt.tokens.colors,
            gradient: current.touched.gradient ? current.tokens.gradient : rebuilt.tokens.gradient,
            typography: current.touched.typography ? current.tokens.typography : rebuilt.tokens.typography,
            shape: current.touched.shape ? current.tokens.shape : rebuilt.tokens.shape,
            buttons: current.touched.buttons ? current.tokens.buttons : rebuilt.tokens.buttons,
            inputs: current.touched.inputs ? current.tokens.inputs : rebuilt.tokens.inputs,
            layout: current.touched.layout ? current.tokens.layout : rebuilt.tokens.layout,
          };

          const preservedByPage = new Map<string, Block[]>();
          for (const page of current.pages) {
            const keep = page.blocks.filter(
              (b) =>
                b.touched ||
                b.starter ||
                b.planLevel === 'explicit' ||
                b.planLevel === 'answered',
            );
            preservedByPage.set(page.name, keep);
          }

          const nextPages: Page[] = rebuilt.pages.map((p) => {
            const kept = preservedByPage.get(p.name) ?? [];
            if (kept.length === 0) return p;
            const merged = [...kept];
            for (const b of p.blocks) {
              if (b.starter) continue;
              if (!merged.some((k) => k.type === b.type)) {
                const footerIdx = merged.findIndex((m) => m.type === 'footer');
                if (footerIdx >= 0) merged.splice(footerIdx, 0, b);
                else merged.push(b);
              }
            }
            return { ...p, blocks: merged.slice(0, 24) };
          });

          const nextDoc: DesignDoc = {
            ...current,
            tokens: nextTokens,
            colorSystem: current.touched.colors ? current.colorSystem : rebuilt.colorSystem,
            plan: { understanding, plan: aiPlan },
            pages: nextPages,
            activePageId: nextPages[0]?.id ?? current.activePageId,
          };
          return commitDoc(nextDoc);
        },

        addPlannedSection: (sectionKey, reason) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const home = current.pages[0];
          if (!home) return { ok: false, reason: 'No page available.' };
          if (home.blocks.some((b) => b.type === sectionKey)) {
            return { ok: true };
          }
          const created = createDefaultBlock(sectionKey);
          created.touched = true;
          created.planLevel = 'explicit';
          const blocks = [...home.blocks];
          const footerIdx = blocks.findIndex((b) => b.type === 'footer');
          if (footerIdx >= 0) blocks.splice(footerIdx, 0, created);
          else blocks.push(created);

          const rawPlan = current.plan as
            | { understanding: Understanding; plan: LayoutPlan }
            | null
            | undefined;
          const nextPlan = rawPlan?.plan
            ? {
                ...rawPlan,
                plan: {
                  ...rawPlan.plan,
                  pages: rawPlan.plan.pages.map((pg, idx) =>
                    idx === 0
                      ? {
                          ...pg,
                          blocks: [
                            ...pg.blocks,
                            {
                              sectionKey,
                              variant: created.variant,
                              level: 'explicit' as const,
                              reason: reason || 'Added from common requirements.',
                            },
                          ],
                        }
                      : pg,
                  ),
                },
              }
            : current.plan;

          return commitDoc({
            ...current,
            pages: current.pages.map((p, idx) =>
              idx === 0 ? { ...p, blocks } : p,
            ),
            plan: nextPlan,
          });
        },

        acceptAllPlanSuggestions: () => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const nextPages = current.pages.map((p) => ({
            ...p,
            blocks: p.blocks.map((b) =>
              b.planLevel === 'suggested'
                ? { ...b, planLevel: 'explicit' as const }
                : b,
            ),
          }));
          const rawPlan = current.plan as
            | { understanding: Understanding; plan: LayoutPlan }
            | null
            | undefined;
          const nextPlan = rawPlan
            ? {
                ...rawPlan,
                plan: {
                  ...rawPlan.plan,
                  pages: rawPlan.plan.pages.map((pg) => ({
                    ...pg,
                    blocks: pg.blocks.map((blk) =>
                      blk.level === 'suggested'
                        ? { ...blk, level: 'explicit' as const }
                        : blk,
                    ),
                  })),
                  suggestions: [],
                },
              }
            : current.plan;
          return commitDoc({ ...current, pages: nextPages, plan: nextPlan });
        },

        removeAllPlanSuggestions: () => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const nextPages = current.pages.map((p) => ({
            ...p,
            blocks: p.blocks.filter(
              (b) => b.touched || b.planLevel !== 'suggested',
            ),
          }));
          const rawPlan = current.plan as
            | { understanding: Understanding; plan: LayoutPlan }
            | null
            | undefined;
          const nextPlan = rawPlan
            ? {
                ...rawPlan,
                plan: {
                  ...rawPlan.plan,
                  pages: rawPlan.plan.pages.map((pg) => ({
                    ...pg,
                    blocks: pg.blocks.filter((blk) => blk.level !== 'suggested'),
                  })),
                  suggestions: [],
                },
              }
            : current.plan;
          return commitDoc({ ...current, pages: nextPages, plan: nextPlan });
        },

        removePlanBlock: (pageName, sectionKey) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const current = state.doc;
          const nextPages = current.pages.map((p) =>
            p.name === pageName
              ? {
                  ...p,
                  blocks: p.blocks.filter((b) => b.type !== sectionKey),
                }
              : p,
          );
          const rawPlan = current.plan as
            | { understanding: Understanding; plan: LayoutPlan }
            | null
            | undefined;
          const nextPlan = rawPlan
            ? {
                ...rawPlan,
                plan: {
                  ...rawPlan.plan,
                  pages: rawPlan.plan.pages.map((pg) =>
                    pg.name === pageName
                      ? {
                          ...pg,
                          blocks: pg.blocks.filter(
                            (blk) => blk.sectionKey !== sectionKey,
                          ),
                        }
                      : pg,
                  ),
                  suggestions: rawPlan.plan.suggestions.filter(
                    (s) => s.sectionKey !== sectionKey,
                  ),
                },
              }
            : current.plan;
          return commitDoc({ ...current, pages: nextPages, plan: nextPlan });
        },

        startFromBlankPage: (siteName) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const blankPage: Page = {
            id: newId('p'),
            name: 'Home',
            blocks: [
              createDefaultBlock('header', { siteName, starter: true }),
              createDefaultBlock('hero', { siteName, starter: true }),
              createDefaultBlock('footer', { siteName, starter: true }),
            ],
          };
          const res = commitDoc(
            {
              ...state.doc,
              pages: [blankPage],
              activePageId: blankPage.id,
              sockets: [],
            },
            { selectedBlockId: null },
          );
          if (res.ok) {
            set((s) => ({ ui: { ...s.ui, step: 1 } }));
          }
          return res;
        },

        addBlock: (pageId, blockOrType, afterBlockId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };

          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };
          const page = state.doc.pages[pageIdx];

          if (page.blocks.length >= 24) {
            return { ok: false, reason: 'Page limit of 20 pieces reached.' };
          }

          const type: BlockType =
            typeof blockOrType === 'string' ? blockOrType : blockOrType.type;
          const currentCount = page.blocks.filter((b) => b.type === type).length;
          const max = getMaxPerPage(type);
          if (currentCount >= max) {
            return {
              ok: false,
              reason:
                max === 1
                  ? `Only one ${type} per page.`
                  : `Maximum of ${max} ${type} pieces per page reached.`,
            };
          }

          const block =
            typeof blockOrType === 'string'
              ? createDefaultBlock(blockOrType, {
                  gradientEnabled: state.doc.tokens.gradient.enabled,
                })
              : blockOrType;

          const parsed = BlockSchema.safeParse(block);
          if (!parsed.success) {
            return { ok: false, reason: parsed.error.issues[0]?.message ?? 'Invalid piece.' };
          }
          if (
            parsed.data.props.background === 'gradient' &&
            !state.doc.tokens.gradient.enabled
          ) {
            return {
              ok: false,
              reason: 'Gradient background requires gradient to be enabled.',
            };
          }

          const nextBlocks = insertBlockInPage(
            page,
            { ...parsed.data, touched: true },
            afterBlockId,
          );
          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          const nextDoc: DesignDoc = { ...state.doc, pages: nextPages };

          const res = commitDoc(nextDoc, { selectedBlockId: parsed.data.id });
          if (!res.ok) return res;
          return { ok: true, data: parsed.data };
        },

        removeBlock: (pageId, blockId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };

          const page = state.doc.pages[pageIdx];
          if (!page.blocks.some((b) => b.id === blockId)) {
            return { ok: false, reason: 'Piece not found.' };
          }

          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx
              ? { ...p, blocks: p.blocks.filter((b) => b.id !== blockId) }
              : p,
          );
          const nextDoc: DesignDoc = {
            ...state.doc,
            pages: nextPages,
            sockets: state.doc.sockets.map((s) =>
              s.afterBlockId === blockId ? { ...s, afterBlockId: null } : s,
            ),
          };
          const nextSelected =
            state.selectedBlockId === blockId ? null : state.selectedBlockId;
          return commitDoc(nextDoc, { selectedBlockId: nextSelected });
        },

        moveBlock: (pageId, blockId, direction) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };

          const page = state.doc.pages[pageIdx];
          const idx = page.blocks.findIndex((b) => b.id === blockId);
          if (idx === -1) return { ok: false, reason: 'Piece not found.' };

          const block = page.blocks[idx];
          if (block.type === 'header') {
            return { ok: false, reason: 'Header must stay first.' };
          }
          if (block.type === 'footer') {
            return { ok: false, reason: 'Footer must stay last.' };
          }

          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= page.blocks.length) {
            return { ok: false, reason: 'Already at the edge.' };
          }

          const targetBlock = page.blocks[targetIdx];
          if (targetBlock.type === 'header') {
            return { ok: false, reason: 'Header must stay first.' };
          }
          if (targetBlock.type === 'footer') {
            return { ok: false, reason: 'Footer must stay last.' };
          }

          const nextBlocks = [...page.blocks];
          nextBlocks[idx] = targetBlock;
          nextBlocks[targetIdx] = block;

          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          return commitDoc({ ...state.doc, pages: nextPages });
        },

        duplicateBlock: (pageId, blockId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };
          const page = state.doc.pages[pageIdx];

          const original = page.blocks.find((b) => b.id === blockId);
          if (!original) return { ok: false, reason: 'Piece not found.' };

          if (page.blocks.length >= 24) {
            return { ok: false, reason: 'Page limit of 20 pieces reached.' };
          }
          const max = getMaxPerPage(original.type);
          const count = page.blocks.filter((b) => b.type === original.type).length;
          if (count >= max) {
            return {
              ok: false,
              reason:
                max === 1
                  ? `Only one ${original.type} per page.`
                  : `Maximum of ${max} ${original.type} pieces per page reached.`,
            };
          }

          const copy: Block = {
            ...structuredClone(original),
            id: newId('b'),
            touched: true,
          };
          const nextBlocks = insertBlockInPage(page, copy, original.id);
          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          const res = commitDoc(
            { ...state.doc, pages: nextPages },
            { selectedBlockId: copy.id },
          );
          if (!res.ok) return res;
          return { ok: true, data: copy };
        },

        updateBlockProps: (pageId, blockId, patch, coalesceKey) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };
          const page = state.doc.pages[pageIdx];
          const blockIdx = page.blocks.findIndex((b) => b.id === blockId);
          if (blockIdx === -1) return { ok: false, reason: 'Piece not found.' };

          const current = page.blocks[blockIdx];
          const candidate = {
            ...current,
            touched: true,
            props: { ...current.props, ...patch },
          };

          const parsed = BlockSchema.safeParse(candidate);
          if (!parsed.success) {
            return {
              ok: false,
              reason: parsed.error.issues[0]?.message ?? 'Invalid prop value.',
            };
          }
          if (
            parsed.data.props.background === 'gradient' &&
            !state.doc.tokens.gradient.enabled
          ) {
            return {
              ok: false,
              reason: 'Gradient background requires gradient to be enabled.',
            };
          }

          const nextBlocks = page.blocks.map((b, i) =>
            i === blockIdx ? parsed.data : b,
          );
          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          return commitDoc({ ...state.doc, pages: nextPages }, { coalesceKey });
        },

        setVariant: (pageId, blockId, variant) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const pageIdx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Page not found.' };
          const page = state.doc.pages[pageIdx];
          const blockIdx = page.blocks.findIndex((b) => b.id === blockId);
          if (blockIdx === -1) return { ok: false, reason: 'Piece not found.' };

          const current = page.blocks[blockIdx];
          const nextProps: Record<string, unknown> = { ...current.props };

          if (current.type === 'header' && variant === 'withButton' && !nextProps.ctaLabel) {
            nextProps.ctaLabel = 'Get started';
          }
          if (current.type === 'contactForm') {
            if (variant === 'basic') {
              nextProps.fields = ['name', 'email', 'message'];
            } else if (variant === 'detailed') {
              const fields = Array.isArray(nextProps.fields)
                ? [...(nextProps.fields as string[])]
                : ['name', 'email', 'message'];
              if (!fields.includes('email')) fields.push('email');
              if (!fields.includes('message')) fields.push('message');
              nextProps.fields = fields;
            }
          }

          const parsed = BlockSchema.safeParse({
            ...current,
            touched: true,
            variant,
            props: nextProps,
          });
          if (!parsed.success) {
            return {
              ok: false,
              reason: parsed.error.issues[0]?.message ?? 'Invalid variant.',
            };
          }

          const nextBlocks = page.blocks.map((b, i) =>
            i === blockIdx ? parsed.data : b,
          );
          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          return commitDoc({ ...state.doc, pages: nextPages });
        },

        fillSocket: (socketId, blockType) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const socket = state.doc.sockets.find((s) => s.id === socketId);
          if (!socket) return { ok: false, reason: 'Socket not found.' };
          if (!socket.accepts.includes(blockType)) {
            return { ok: false, reason: `Socket does not accept ${blockType}.` };
          }

          const pageIdx = state.doc.pages.findIndex((p) => p.id === socket.pageId);
          if (pageIdx === -1) return { ok: false, reason: 'Socket page not found.' };
          const page = state.doc.pages[pageIdx];

          if (page.blocks.length >= 24) {
            return { ok: false, reason: 'Page limit of 20 pieces reached.' };
          }
          const max = getMaxPerPage(blockType);
          if (page.blocks.filter((b) => b.type === blockType).length >= max) {
            return { ok: false, reason: `Maximum of ${max} ${blockType} per page.` };
          }

          const block = createDefaultBlock(blockType, {
            fromTopicId: socket.topicId,
            gradientEnabled: state.doc.tokens.gradient.enabled,
          });
          const nextBlocks = insertBlockInPage(page, block, socket.afterBlockId);
          const nextPages = state.doc.pages.map((p, i) =>
            i === pageIdx ? { ...p, blocks: nextBlocks } : p,
          );
          const nextSockets = state.doc.sockets.filter((s) => s.id !== socketId);

          const res = commitDoc(
            { ...state.doc, pages: nextPages, sockets: nextSockets },
            { selectedBlockId: block.id },
          );
          if (!res.ok) return res;
          return { ok: true, data: block };
        },

        skipSocket: (socketId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const socket = state.doc.sockets.find((s) => s.id === socketId);
          if (!socket) return { ok: false, reason: 'Socket not found.' };

          const nextSockets = state.doc.sockets.filter((s) => s.id !== socketId);
          const res = commitDoc({ ...state.doc, sockets: nextSockets });
          if (res.ok && !state.skippedSocketTopics.includes(socket.topicId)) {
            set({
              skippedSocketTopics: [...state.skippedSocketTopics, socket.topicId],
            });
          }
          return res;
        },

        setTokenGroup: (group, value, coalesceKey) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const schema = TOKEN_GROUP_SCHEMAS[group];
          const parsed = schema.safeParse(value);
          if (!parsed.success) {
            return {
              ok: false,
              reason: parsed.error.issues[0]?.message ?? `Invalid ${group} value.`,
            };
          }

          const nextTokens: Tokens = {
            ...state.doc.tokens,
            [group]: parsed.data,
          } as Tokens;
          let nextCs = state.doc.colorSystem;

          if (group === 'colors') {
            const nextColors = parsed.data as Tokens['colors'];
            const prevColors = state.doc.tokens.colors;
            const prevManual = nextTokens.manual ?? [];
            const addedRoles = COLOR_ROLE_KEYS.filter(
              (r) => nextColors[r] !== prevColors[r] && !prevManual.includes(r),
            );
            if (addedRoles.length > 0) {
              nextTokens.manual = [...prevManual, ...addedRoles].slice(0, 8);
            }
          }

          if (group === 'gradient') {
            const nextGrad = parsed.data as Tokens['gradient'];
            const prevStops = state.doc.tokens.gradient.stops;
            const stopsChanged =
              nextGrad.stops.length !== prevStops.length ||
              nextGrad.stops.some(
                (s, i) =>
                  s.color !== prevStops[i]?.color || s.pos !== prevStops[i]?.pos,
              );
            if (stopsChanged) {
              nextTokens.link = { gradient: false };
              if (nextCs) {
                nextCs = { ...nextCs, linkGradient: false };
              }
            }
          }

          // If gradient was disabled, clear 'gradient' background on blocks
          let nextPages = state.doc.pages;
          if (group === 'gradient' && !nextTokens.gradient.enabled) {
            nextPages = state.doc.pages.map((p) => ({
              ...p,
              blocks: p.blocks.map((b) =>
                b.props.background === 'gradient'
                  ? ({ ...b, props: { ...b.props, background: 'default' } } as Block)
                  : b,
              ),
            }));
          }

          const nextDoc: DesignDoc = {
            ...state.doc,
            ...(nextCs ? { colorSystem: nextCs } : {}),
            tokens: nextTokens,
            touched: { ...state.doc.touched, [group]: true },
            pages: nextPages,
          };
          return commitDoc(nextDoc, { coalesceKey });
        },

        applyStylePreset: (tokens) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const cloned = cloneTokens(tokens);
          let nextPages = state.doc.pages;
          if (!cloned.gradient.enabled) {
            nextPages = state.doc.pages.map((p) => ({
              ...p,
              blocks: p.blocks.map((b) =>
                b.props.background === 'gradient'
                  ? ({ ...b, props: { ...b.props, background: 'default' } } as Block)
                  : b,
              ),
            }));
          }

          const nextDoc: DesignDoc = {
            ...state.doc,
            tokens: cloned,
            touched: {
              colors: true,
              gradient: true,
              typography: true,
              shape: true,
              buttons: true,
              inputs: true,
              layout: true,
            },
            pages: nextPages,
          };
          return commitDoc(nextDoc);
        },

        addPage: (name) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (state.doc.pages.length >= 12) {
            return { ok: false, reason: 'Page limit reached' };
          }
          const baseName = cleanName(name ?? `Page ${state.doc.pages.length + 1}`) || `Page ${state.doc.pages.length + 1}`;
          const finalName = uniquePageName(baseName, state.doc.pages);
          const firstHeader = state.doc.pages[0]?.blocks.find((b) => b.type === 'header');
          const siteName = firstHeader?.type === 'header' ? firstHeader.props.siteName : 'Your site name';
          const navStyle = firstHeader?.type === 'header' ? firstHeader.props.navStyle : 'links';

          const header = createDefaultBlock('header', { siteName, starter: true });
          if (header.type === 'header') header.props.navStyle = navStyle;

          const newPage: Page = {
            id: newId('p'),
            name: finalName,
            blocks: [header, createDefaultBlock('footer', { siteName, starter: true })],
          };
          const nextDoc: DesignDoc = {
            ...state.doc,
            pages: [...state.doc.pages, newPage],
            activePageId: newPage.id,
          };
          const res = commitDoc(nextDoc, { selectedBlockId: null });
          if (!res.ok) return res;
          return { ok: true, data: newPage };
        },

        addPageFromTemplate: (name, sections) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (state.doc.pages.length >= 12) {
            return { ok: false, reason: 'Page limit reached' };
          }
          const baseName = cleanName(name) || `Page ${state.doc.pages.length + 1}`;
          const finalName = uniquePageName(baseName, state.doc.pages);
          const firstHeader = state.doc.pages[0]?.blocks.find((b) => b.type === 'header');
          const siteName = firstHeader?.type === 'header' ? firstHeader.props.siteName : 'Your site name';
          const navStyle = firstHeader?.type === 'header' ? firstHeader.props.navStyle : 'links';

          const blocks: Block[] = sections.slice(0, 24).map((t) => {
            const b = createDefaultBlock(t, { siteName, starter: t === 'header' || t === 'footer' });
            if (b.type === 'header') b.props.navStyle = navStyle;
            return b;
          });
          if (!blocks.some((b) => b.type === 'header')) {
            const h = createDefaultBlock('header', { siteName, starter: true });
            if (h.type === 'header') h.props.navStyle = navStyle;
            blocks.unshift(h);
          }
          if (!blocks.some((b) => b.type === 'footer')) {
            blocks.push(createDefaultBlock('footer', { siteName, starter: true }));
          }

          const newPage: Page = {
            id: newId('p'),
            name: finalName,
            blocks: blocks.slice(0, 24),
          };
          const nextDoc: DesignDoc = {
            ...state.doc,
            pages: [...state.doc.pages, newPage],
            activePageId: newPage.id,
          };
          const res = commitDoc(nextDoc, { selectedBlockId: null });
          if (!res.ok) return res;
          return { ok: true, data: newPage };
        },

        renamePage: (pageId, name) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const page = state.doc.pages.find((p) => p.id === pageId);
          if (!page) return { ok: false, reason: 'Page not found.' };

          const cleaned = cleanName(name);
          if (!cleaned) {
            return { ok: false, reason: 'Page name cannot be empty.' };
          }
          const finalName = uniquePageName(cleaned, state.doc.pages, pageId);
          const nextPages = state.doc.pages.map((p) =>
            p.id === pageId ? { ...p, name: finalName } : p,
          );
          return commitDoc({ ...state.doc, pages: nextPages });
        },

        duplicatePage: (pageId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (state.doc.pages.length >= 12) {
            return { ok: false, reason: 'Page limit reached' };
          }
          const idx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (idx === -1) return { ok: false, reason: 'Page not found.' };
          const orig = state.doc.pages[idx];

          const finalName = uniquePageName(orig.name, state.doc.pages);
          const copy: Page = {
            id: newId('p'),
            name: finalName,
            blocks: orig.blocks.map((b) => ({
              ...structuredClone(b),
              id: newId('b'),
            })),
          };
          const nextPages = [...state.doc.pages];
          nextPages.splice(idx + 1, 0, copy);
          const res = commitDoc(
            { ...state.doc, pages: nextPages, activePageId: copy.id },
            { selectedBlockId: null },
          );
          if (!res.ok) return res;
          return { ok: true, data: copy };
        },

        movePage: (pageId, direction) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const idx = state.doc.pages.findIndex((p) => p.id === pageId);
          if (idx === -1) return { ok: false, reason: 'Page not found.' };
          const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= state.doc.pages.length) {
            return { ok: false, reason: 'Cannot move page further.' };
          }
          const nextPages = [...state.doc.pages];
          nextPages[idx] = nextPages[targetIdx];
          nextPages[targetIdx] = state.doc.pages[idx];
          return commitDoc({ ...state.doc, pages: nextPages });
        },

        deletePage: (pageId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (state.doc.pages.length <= 1) {
            return { ok: false, reason: 'Cannot delete the only page.' };
          }
          if (!state.doc.pages.some((p) => p.id === pageId)) {
            return { ok: false, reason: 'Page not found.' };
          }
          const nextPages = state.doc.pages.filter((p) => p.id !== pageId);
          const nextActive =
            state.doc.activePageId === pageId
              ? nextPages[0].id
              : state.doc.activePageId;
          const nextSockets = state.doc.sockets.filter((s) => s.pageId !== pageId);
          return commitDoc(
            {
              ...state.doc,
              pages: nextPages,
              activePageId: nextActive,
              sockets: nextSockets,
            },
            { selectedBlockId: null },
          );
        },

        setActivePage: (pageId) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          if (!state.doc.pages.some((p) => p.id === pageId)) {
            return { ok: false, reason: 'Page not found.' };
          }
          set({
            doc: { ...state.doc, activePageId: pageId },
            selectedBlockId: null,
          });
          return { ok: true };
        },

        selectBlock: (blockId) => set({ selectedBlockId: blockId }),

        ignoreMismatch: (topicId, kind) => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const key = `${topicId}:${kind}`;
          if (state.doc.ignoredMismatches.includes(key)) {
            return { ok: true };
          }
          if (state.doc.ignoredMismatches.length >= 20) {
            return { ok: false, reason: 'Maximum ignored mismatches reached.' };
          }
          return commitDoc({
            ...state.doc,
            ignoredMismatches: [...state.doc.ignoredMismatches, key],
          });
        },

        undo: () => {
          const state = get();
          if (!state.doc || state.history.length === 0) return false;
          const previous = state.history[state.history.length - 1];
          const nextHistory = state.history.slice(0, -1);
          const nextFuture = [state.doc, ...state.future].slice(0, MAX_HISTORY);
          const nextSelected = blockExists(previous, state.selectedBlockId)
            ? state.selectedBlockId
            : null;
          set({
            doc: previous,
            history: nextHistory,
            future: nextFuture,
            selectedBlockId: nextSelected,
            lastCoalesceKey: null,
            lastCoalesceAt: 0,
            lastActionSeq: state.lastActionSeq + 1,
          });
          return true;
        },

        redo: () => {
          const state = get();
          if (!state.doc || state.future.length === 0) return false;
          const next = state.future[0];
          const nextFuture = state.future.slice(1);
          const nextHistory = [...state.history, state.doc].slice(-MAX_HISTORY);
          const nextSelected = blockExists(next, state.selectedBlockId)
            ? state.selectedBlockId
            : null;
          set({
            doc: next,
            history: nextHistory,
            future: nextFuture,
            selectedBlockId: nextSelected,
            lastCoalesceKey: null,
            lastCoalesceAt: 0,
            lastActionSeq: state.lastActionSeq + 1,
          });
          return true;
        },

        saveDesign: () => {
          const state = get();
          if (!state.doc) return { ok: false, reason: 'No design loaded.' };
          const candidate: DesignDoc = {
            ...state.doc,
            savedAt: new Date().toISOString(),
          };
          const parsed = parseDesignDoc(candidate);
          if (!parsed.ok) {
            return { ok: false, reason: parsed.errors[0] ?? 'Invalid design.' };
          }
          set({ doc: parsed.doc });
          return { ok: true, data: parsed.doc };
        },

        clearAll: () => {
          flushDesignPersist();
          set({
            doc: null,
            selectedBlockId: null,
            history: [],
            future: [],
            lastCoalesceKey: null,
            lastCoalesceAt: 0,
            skippedSocketTopics: [],
            answersChanged: false,
            storageTooLarge: false,
            ui: { ...INITIAL_UI },
          });
        },
      };
    },
    {
      name: 'rhea-design-v1',
      version: 2,
      storage: createJSONStorage(() => debouncedStateStorage),
      partialize: (state) => ({ doc: state.doc }),
      migrate: (persisted, version) => {
        if ((version !== 1 && version !== 2) || !persisted || typeof persisted !== 'object') {
          return { doc: null } as unknown as DesignStoreState;
        }
        const candidate = (persisted as { doc?: unknown }).doc;
        if (!candidate) {
          return { doc: null } as unknown as DesignStoreState;
        }
        const parsed = parseDesignDoc(candidate);
        if (!parsed.ok) {
          return { doc: null } as unknown as DesignStoreState;
        }
        return { doc: parsed.doc } as unknown as DesignStoreState;
      },
    },
  ),
);
