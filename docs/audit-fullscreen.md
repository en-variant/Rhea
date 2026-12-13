# Full Screen Editing Audit (Spec 5 Section C)

## Existing Layout
- **Container (`components/studio/StudioClient.tsx`)**:
  - Single root `div[data-tour="studio-overview"]` with `flex h-dvh flex-col overflow-hidden bg-cream text-forestDeep font-sans`.
  - Renders `<TopBar />`, `<CoachLine />`, `<main>` (with `StepPlan`, `StepLook`, `StepPages`, or `StepCheckSave`), and lazy drawers (`LazyAdvancedDrawer`, `LazySpotlightTour`, `PhotoPickerModal`).
- **Pages Step (`components/studio/StepPages.tsx`)**:
  - Renders the page tab bar, `<DeviceFrame><CanvasRoot><BlockRenderer /></CanvasRoot></DeviceFrame>`, `<LazySectionCard />` (floating fixed right/bottom), `<LazySectionPicker />`, and `<LazyAddPagePicker />`.
- **Scroll Locking**:
  - Studio root already uses `h-dvh overflow-hidden`; inner `main` / canvas area scrolls independently.

## Missing Against Spec 5 Section C
1. **Full Screen Toggle & Container Class**:
   - No `'Full screen'` button (icon + word) on the Pages step or in the Section card yet.
   - Needs `fullscreen: boolean` in `ui` state (`store.ts`), toggled by class (`fixed inset-0 z-40` on the same container — NO unmount, NO portal, so doc, selection, scroll, and camera survive with zero block re-renders).
   - Body scroll locked (`document.body.style.overflow = 'hidden'`) while full screen is active, restored on exit.
   - Optional `'Hide browser bars'` button when `document.documentElement.requestFullscreen` exists.
   - Phones (`< 640px`) start in full screen when entering `step === 2` (Pages).
2. **Full Screen Layout (C.2)**:
   - Slim top bar in full screen (shows `'Exit full screen'`, page name, Undo/Redo, Try it, `'Save'`).
   - Left `'Sections'` drawer (with Move up / Move down buttons) toggleable on Pages step when in full screen.
   - Docked Section card on desktop in full screen (instead of covering canvas), plus drawers for Section picker and Advanced settings.
3. **Esc Order & Focus Return (C.3)**:
   - Pressing `Escape` closes Section card first, then open drawer (Sections / Picker / Advanced), then exits full screen and returns focus to the Full screen toggle button.
   - Recompute camera/DeviceFrame size (`ResizeObserver` already observes the container, plus dispatch resize/recompute on toggle).
