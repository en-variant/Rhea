# Catalogue Audit (Spec 4 Section 0.2 & Section E)

## Existing State
- **Block Types & Components (`lib/studio/schema.ts`, `lib/studio/blocks.ts`, `components/studio/blocks/*.tsx`)**:
  - All 32 block types (Tier 1, Tier 2, Tier A, and Tier B: `stats`, `logoStrip`, `steps`, `videoSection`, `announcementBar`, `menuList`, `pricingTable`, `bookingForm`, `testimonials`, `faq`, `team`, `cardGrid`, `openingHours`, `mapLocation`, `aboutBio`, `productDetail`, `cart`, `checkoutForm`, `orderConfirmation`) are defined in `BLOCK_TYPES`, `BLOCK_CATALOG`, and `components/studio/blocks/*.tsx`.
  - `CheckoutFormBlock.tsx` already separates non-editable Payment boxes from customer/shipping inputs.
  - `SectionCard.tsx` already includes editors for Tier A and Tier B blocks.
- **Section Picker (`components/studio/SectionPicker.tsx`)**:
  - Search, `Recommended` and `All` tabs, category chips (`PICKER_GROUPS`), friendly names, and disabled reasons are implemented.
  - Currently renders 32 live `BlockRenderer` instances (`LiveSectionThumb`) rather than lightweight memoised SVG `ThumbSpec` thumbnails.

## Partial / Missing
1. **Limits (Spec 4 §0.2)**:
   - `lib/studio/schema.ts` currently caps `pages` at `8` (must be `12`) and `blocks` per page at `20` (must be `24`).
   - `lib/studio/store.ts` currently caps `blocks.length >= 20` (lines 1640, 1773, 1910, and `slice(0, 20)`) and `pages.length >= 8` (lines 2058, 2105).
   - `components/studio/SectionCard.tsx` currently checks `page.blocks.length < 20`.
2. **SVG Thumbnails (`lib/studio/thumbs.ts`)**:
   - Missing `lib/studio/thumbs.ts` with a distinct `ThumbSpec` for all 32 block types and a memoised SVG component (`SectionThumbSvg`) used by `SectionPicker.tsx`.
3. **Page Templates & 'Add a page' Picker (Spec 4 §E.5)**:
   - `StepPages.tsx` currently calls `addPage()` directly without a template picker, search, category chips, or Checkout's `'Also add Cart and Order confirmed'` offer.
4. **Lazy Chunk Splitting by Tier**:
   - `components/studio/blocks/BlockRenderer.tsx` statically imports all 32 block components. Tier A and Tier B blocks should be lazy-loaded in production builds so unused blocks stay out of the main Studio chunk.
