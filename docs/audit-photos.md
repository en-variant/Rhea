# Stock Photos Audit (Spec 4 Section F & Spec 5 Section F)

## Existing Implementation
- **Routes**:
  - `app/api/studio/photos/route.ts` (`GET`): reads `UNSPLASH_ACCESS_KEY` server-only, rate-limits (30/min per IP), caches categories for 24h and searches for 1h, queries `https://api.unsplash.com/search/photos` with `per_page=12`, `content_filter=high`.
  - `app/api/studio/photos/track/route.ts` (`POST`): validates `downloadLocation` hostname is `api.unsplash.com`, dedupes by `photoId`, sends `Client-ID` download trigger.
- **Helpers & Store**:
  - `lib/studio/photos.ts`: closed `PHOTO_CATEGORY_QUERIES` (16 categories), `appendUnsplashUtm` (`utm_source=rhea&utm_medium=referral`), `buildUnsplashImageUrl`, `candidateToPhotoRef`.
  - `lib/studio/store.ts`: `setSlotPhoto`, `markPhotoTracked`, `clearAllPhotos`.
- **UI & Rendering**:
  - `components/studio/blocks/PhotoSlot.tsx`: renders `<img>` with `loading="lazy"`, `buildUnsplashImageUrl`, photographer credit link + Unsplash link.
  - `components/studio/PhotoPickerModal.tsx`: `autoFillPhotos(category)`, search & picker modal, download tracking on pick.
  - `components/studio/StepCheckSave.tsx`: lists photo credits and allows clearing reference photos.
  - `lib/studio/export.ts`: includes photo credits in `design-summary.md` and `doc.photos` in `design.json`.

## Gaps Against Spec 4 Section F & Spec 5 Section F
1. **URL Host & Parameter Validation**:
   - `app/api/studio/photos/route.ts` (`whitelistItem`) does not validate that `item.urls.raw` has hostname `images.unsplash.com` (`https:`), nor does `PhotoRefSchema` in `lib/studio/schema.ts` enforce `images.unsplash.com` / `unsplash.com` hostnames or `buildUnsplashImageUrl` parameter whitelist.
2. **Route Paths (`/api/stock` & `/api/stock/track`)**:
   - Spec 4 §F names `GET /api/stock` and `POST /api/stock/track`. Currently only `/api/studio/photos` and `/api/studio/photos/track` exist. We should expose `/api/stock` and `/api/stock/track` reusing the same handlers so both paths work.
3. **4 Related Categories & Failure Modes**:
   - `PhotoPickerModal.tsx` does not yet offer up to 4 related category chips based on the plan's `photoCategory`.
   - `app/api/studio/photos/route.ts` returns `{ enabled: true, photos: [] }` on 403/429 without flagging `rateLimited: true` so the UI can show `'Reference photos are busy right now. Placeholder boxes will still work.'`.
4. **Save-Time Download Tracking & Brief Toggle (Spec 4 §F.2 & Spec 5 §F)**:
   - `PhotoPickerModal.tsx` tracks when picking a photo, but `saveDesign` / `StudioClient.tsx` does not trigger one track request per distinct untracked photo still in `doc.photos` on Save.
   - `DesignDoc` does not yet store `includeReferencePhotos?: boolean` (default `true`) for brief/snapshot export, nor does `PhotoSlot` / `StepCheckSave` have a `'Turn off reference photos'` toggle that preserves or clears cleanly.
5. **Share-Link Exclusion**:
   - Need to verify share encoding strips `photos` (and shows explanatory note when photos were present).
