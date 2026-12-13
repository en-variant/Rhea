# Studio Colour, Schema v2 & Toast Audit (STEP 0)

Generated before Prompt 1 implementation against `docs/studio-spec-4-smart.md` (sections 0, D, H.1, H.2, I.1) and `docs/studio-spec-5-platform.md`.

## 1. Contrast helpers (`lib/studio/contrast.ts`, `lib/studio/derive.ts`)
- **Exists & matches Spec 4 §0.1:**
  - `onColor(bg)` in [lib/studio/contrast.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/contrast.ts#L39-L44) compares `contrast('#FFFFFF', bg)` vs `contrast('#000000', bg)` and returns `'#FFFFFF' | '#000000'`.
  - `deriveOnColors(colors)` in [lib/studio/derive.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/derive.ts#L45-L55) returns `'#FFFFFF' | '#000000'` for `onPrimary`, `onSecondary`, and `onAccent`.
- **Missing / check:** Verify all existing unit tests expect `#000000` (not `#111111`) and add explicit worst-case mid-tone contrast assertions (`>= 4.5`).

## 2. Colour engine (`lib/studio/color.ts` vs `lib/studio/colour.ts`) & Palettes (`lib/studio/palettes.ts`)
- **Partial / mismatch with Spec 4 §D.1–D.2:**
  - [lib/studio/color.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/color.ts) implements OKLCH-based `derivePalette` with `HarmonyId = 'mono' | 'analogous' | 'complement' | 'triad'` and `SchemeId = 'light' | 'soft' | 'dark'`.
  - **Missing:** Spec 4 §D.1–D.2 requires [lib/studio/colour.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/colour.ts) exporting `hexToHsl`, `hslToHex`, and `generatePalette(primaryHex, harmony, scheme)` returning `{ colors, gradientStops }` with `harmony: 'calm' | 'lively' | 'balanced'` and `scheme: 'light' | 'dark'`, exact HSL rules, `0.02` lightness contrast repair (`text/background >= 7`, `muted/background >= 4.5`, `muted/surface >= 4.5`), and uppercase `#RRGGBB` gradient stops.
- **Palettes ([lib/studio/palettes.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/palettes.ts)):**
  - **Exists:** 8 palettes (`forestCream`, `ocean`, `sunset`, `midnight`, `blush`, `mono`, `lavender`, `earth`).
  - **Missing (Spec 4 §D.8):** The 4 new palettes (`Coffee`, `Garden`, `Citrus`, `Slate`) and contrast verification across all 12 palettes.

## 3. Schema v2 & Migration (`lib/studio/schema.ts`)
- **Partial:**
  - [lib/studio/schema.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/schema.ts) already defines `DesignDocSchema` (`v: z.literal(2)`), `plan`, `photos`, and `migrateDesignDocV1ToV2(v1)`.
  - **Mismatch with Spec 4 §D.4 & §0.5:** Currently manual/harmony/scheme/link live on `DesignDoc.colorSystem` instead of on `Tokens` (`tokens.harmony`, `tokens.scheme`, `tokens.manual`, `tokens.link: { gradient: boolean }`). `migrateDesignDocV1ToV2` hardcodes `look: 'cleanMinimal', harmony: 'mono'` rather than inferring harmony from the nearest look and populating `tokens.harmony`, `tokens.scheme`, `tokens.manual: []`, `tokens.link: { gradient: true }`.

## 4. Main colour, Linking & Bold Look Gradient (`lib/studio/store.ts`, `components/studio/StepLook.tsx`, `components/studio/DesignTab.tsx`)
- **Partial:**
  - `applyMainColour` in [lib/studio/store.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/store.ts) updates `colors` and `gradient.stops` when `colorSystem.linkGradient` is true, keeping `gradient.enabled`, `kind`, `angle`, and `usedOn`, and is wired to `StepLook`.
  - **Missing / partial:**
    - Needs to read/write `tokens.harmony`, `tokens.scheme`, `tokens.manual` (8 role keys), and `tokens.link.gradient` per §D.3–D.4 (and accept optional `harmony` parameter: `applyMainColour(hex, harmony?)`).
    - Look defaults in §D.3: `cleanMinimal -> calm`, `boldExpressive -> lively`, `warmFriendly -> calm`, `calmProfessional -> balanced`.
    - Advanced settings ([components/studio/DesignTab.tsx](file:///home/en_variant/Desktop/2025/Rhea/components/studio/DesignTab.tsx)) lacks the explicit `'Matching colours: On/Off'` toggle and `'Reset to matching colours'` button wired to `tokens.manual` and `tokens.link.gradient`, and editing a gradient stop manually must set `tokens.link.gradient = false`.
    - `applyBlend` / Bold look gradient recolouring must keep the hero gradient stops synced to `generatePalette` whenever `tokens.link.gradient` is true, so changing Main colour on Bold look visibly changes both hero gradient stops.

## 5. Look Data & Suggest Controls (`lib/studio/looks.ts`, `components/studio/StepLook.tsx`)
- **Exists:** `STUDIO_LOOKS` (4 base looks), `EXTENDED_LOOKS` (12 presets), `FONT_PAIRS` (4 pairs), `PALETTES`.
- **Missing (Spec 4 §D.5–D.7):**
  - The 4 visible `'Suggest'` controls under Look/Main colour/Fonts (`'Suggest matching colours'` with Calm/Lively/Balanced 5-swatch strips, `'Suggest a main colour'` with up to 3 candidates from §D.6 + explicit colour first, `'Suggest fonts'` ranked per §D.7, `'Suggest a look'` / `'Best match for your request'`).
  - Imperative hover/focus CSS variable preview on `CanvasRoot` (no store write / no history entry on hover; restored on pointer leave/blur; click commits one history entry).

## 6. Toast System & H.2 Defect (`components/studio/StudioClient.tsx`, `components/studio/SectionCard.tsx`)
- **Exists:** Single toast in [components/studio/StudioClient.tsx](file:///home/en_variant/Desktop/2025/Rhea/components/studio/StudioClient.tsx#L475-L535) with pause-on-hover/focus and Undo button on delete.
- **Defects & Partial items (Spec 4 §H.2):**
  1. **Expiry duration:** Delete/saved toasts currently use `8000` ms instead of `6000` ms.
  2. **Clear on new action:** Triggering a new edit/action in the store does not automatically clear an earlier toast (`lastActionAt` / store or callback).
  3. **Removal text omits page name:** `handleDeleteWithToast` sets `${friendlyName} removed.` instead of naming the page (`${friendlyName} removed from ${pageName}.`).
  4. **Cause of `'Big opening area removed'` appearing while Hero was visible:** Previously, the toast was fixed at `bottom-20 left-1/2`, was not scoped to page-aware removal naming (`from Page 2`), had an 8-second lifetime without clearing on subsequent actions, and on multi-page sites deleting a Hero on another page (or before switching back to Home where Home still has its own Hero) left `'Big opening area removed.'` sitting over the visible Hero on Home with no indication of which page lost its section.
  5. **Positioning:** Must sit clearly above the bottom edge of the viewport and below the coach line without covering canvas controls.
