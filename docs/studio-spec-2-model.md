RHEA STUDIO SPEC 2: BEHAVIOUR, CONTROLS, COORDINATION, PERFORMANCE

A. ENTRY, EXIT AND COORDINATION WITH THE REST OF RHEA
A.1 Entry points: (1) the Decide screen, a secondary button 'Customise through puzzle' in the question header area; (2) the Brief step, a secondary button 'Design your layout'. At most one icon, never an arrow. Both open /studio?from=decide or /studio?from=brief. Prefetch the Studio chunk on hover and on focus of these buttons.
A.2 First open: compute the seed hash from the current analysis and answers. No design exists yet: run seedFromAnswers and store the result as the document. A design exists with the same hash: open it unchanged. A design exists with a different hash: open it and show the banner 'Your answers changed since this layout was prepared.' with two buttons, 'Add new suggestions' and 'Keep my layout'. 'Add new suggestions' may only add new sockets, add new seed notes, and update token groups whose touched flag is false. It never removes or edits a block the client placed or edited and never changes a touched group.
A.3 'Reset to my answers': a confirm dialog, then a full re-seed. It is undoable.
A.4 Exit: 'Back to questions' returns to Decide at the question the client left; 'Back to brief' appears when from=brief. Changes autosave locally, so leaving is never blocked.
A.5 Save design: validate with Zod, set savedAt, append a decision-log entry { topicId: 'design', source: 'client', at }, show the toast 'Design saved to your brief.' with the buttons 'Back to questions' and 'View brief'.
A.6 Brief integration: add a section 'Visual direction (designed by the client)' containing: the line 'Design reference made by the client. Your freelancer builds the final site.'; colours as swatches with hex codes; the gradient (if enabled) as text and a swatch; fonts and computed sizes; shape, button and form choices; the page list with the piece names on each page; 'Starting points the client did not change: <group names>'; 'Differs from your answers: <list>' (from compareDesignToAnswers, excluding ignored items). Never show effort or estimate badges here.
A.7 Share link: include the design in the shared state (version 4) only if the encoded hash stays within 6000 characters; otherwise omit it and show 'The design is too large for a link. Download design.json.' Links of older versions must still open.
A.8 Freelancer and shared-link view: the Studio opens read-only: no shelf, no inspector editing, Preview mode on, page tabs and device toggle available, and a 'Design tokens' panel that lists every token with a Copy button, plus 'Download design.json', 'Download tokens.css' and 'Download design-summary.md'.
A.9 Accounts: the Studio works for guests and signed-in users. The Studio itself writes nothing to any database.

B. SCREEN LAYOUT
B.1 Desktop (1100px and wider): the shell is h-dvh with grid rows [56px, 1fr, 40px]; the page itself never scrolls. Row 1 is the top bar. Row 2 has three columns: shelf 240px, canvas 1fr, inspector 340px; each scrolls on its own (min-h-0, overflow-y-auto). Row 3 is the issues strip (40px; expands to a 240px overlay). The shelf and inspector each collapse with a button; the collapsed state persists.
B.2 900 to 1099px: the shelf becomes an 'Add piece' popover in the top bar; the inspector stays.
B.3 Under 900px: the canvas is full width; the inspector becomes a bottom sheet with snaps at 35, 70 and 100 percent (reuse the existing bottom sheet); 'Add piece' opens a menu; reorder uses buttons only; drag is disabled.
B.4 The chrome uses Rhea's own style: Forest, Cream, Fraunces for titles, DM Sans for text, JetBrains Mono for small labels. No looping animation. The only primary button in the top bar is 'Save design'.

C. TOP BAR (left to right)
Back link; page tabs (each shows the page name, the active one is underlined; an 'Add page' button at the end, disabled at 8 pages with the text 'Page limit reached'; each tab has a small menu: Rename, Duplicate, Move left, Move right, Delete, where Delete is disabled with one page and asks for confirmation otherwise); device toggle (Desktop 1100, Tablet 768, Mobile 390; these are canvas container widths, not window widths); Undo; Redo; 'Reset to my answers'; an Edit and Preview switch; 'Save design' (primary).

D. SHELF (called 'Pieces'; this is the puzzle)
D.1 Groups: Navigation (header); Sections (hero, text, features, gallery, ctaBanner, blogList); Forms (contactForm, loginForm, registerForm, newsletter); Commerce (shopGrid); Footer (footer). Tier 2 pieces appear only after they are built.
D.2 Each piece row has a small inline SVG icon, its name, a one-line purpose and an 'Add' button. Add inserts after the selected block, or before the footer when nothing is selected. A piece at its maximum count is disabled and shows the reason as text ('Only one header per page').
D.3 Drag (Tier 2, desktop only, native HTML5 drag and drop): on drag start, valid drop gaps and compatible sockets get a dotted forest outline; invalid targets show the reason ('Header must stay first'). Dropping on a socket fills it. The 'Add' button is always a complete alternative.
D.4 Sockets: a socket renders in the canvas as a dashed ghost block with its label and the buttons 'Fill with <piece name>' (one per accepted type) and 'Skip'. Fill replaces the socket with a default block (default props, fromTopicId set). Skip removes the socket and remembers it so 'Add new suggestions' does not bring it back.
D.5 Calm motion: a placed piece fades in and rises 12px over 250ms and its block gets one 600ms outline pulse. Nothing else animates.

E. CANVAS
E.1 DeviceFrame: a box whose inner width equals the chosen device width, scaled down with transform: scale to fit the free space (recomputed with ResizeObserver, never above 1). The page is one column of blocks in page order inside a container with container-type: inline-size, so layouts react to the frame width and not the window width.
E.2 Edit mode: blocks are selectable and everything inside them is inert (pointer-events none). Click selects: a 2px forest outline, a small label chip with the piece name, and the Block tab opens. Hover shows a lighter outline only. Escape deselects. Caption under the frame: 'Design reference made by the client. Your freelancer builds the final site.' plus 'Example text. Edit it in the panel.'
E.3 Preview mode: outlines and sockets are hidden and demo interactions are on: nav links switch pages; forms validate (required fields, email format) and on success show 'Demo only. Nothing was sent.'; the login form shows 'Demo only.'; buttons show their hover style; no network, no navigation, no window.open.
E.4 Empty page: a dashed box 'This page has no pieces yet.' with an 'Add piece' button.
E.5 Every block component is a pure presentational component. It reads design values only from CSS variables and data attributes (section H) and never imports the store.

F. INSPECTOR (right, 340px)
Tabs: Block (only when a block is selected), Page, Design. Only the active tab and only the open accordion section are mounted.
F.1 Block tab: the piece name; variant as a segmented control; one labelled field per prop with a live character counter; toggles; list editors (features items, contact fields) with Add and Remove that respect the limits; background (select); spacing (segmented); an action row: Move up, Move down, Duplicate (disabled at the maximum), Delete (undoable, with an Undo toast). If block.fromTopicId exists, show 'Show the question' (opens it in Decide).
F.2 Page tab: the name field, Duplicate, Delete, and the list of pieces on the page (click to select, with Move up and Move down buttons).
F.3 Design tab, an accordion with one open section at a time:
  1. Presets: 8 palettes (small swatch rows; applying one changes colours only and sets touched.colors); 6 gradient presets (applies the gradient group); 2 style starting points (applies every token group, after a confirm dialog because it overwrites choices).
  2. Colours: eight roles. Each row has a label, a native color input and a hex field. An invalid hex shows a message with an icon under the field and keeps the previous value. Contrast badges (a word and an icon: 'Pass' or 'Low contrast') for: text on background, text on surface, onPrimary on primary, onAccent on accent, muted on background (4.5), border on background (information only, 1.5). 'Suggest a fix' computes the nearest accessible variant by moving lightness in HSL, at most 20 steps, shows the suggested hex and an 'Apply' button, and never applies anything by itself.
  3. Gradient: a toggle; kind (segmented); angle slider 0 to 360 in steps of 5 with a number field (hidden for radial); 2 or 3 stop rows (colour input, hex field, position slider 0 to 100) with Add stop (max 3) and Remove (min 2); 'Used on' checkboxes (Hero background, Primary buttons, Header, CTA banner); a 48px preview bar; a warning with an icon and words when the derived text colour is below 4.5 against any stop.
  4. Typography: heading font and body font (keyboard-accessible listbox; names in the UI font); base size slider 14 to 20; scale ratio, heading weight and line height as segmented controls; a heading tracking toggle; a specimen box drawn in the chosen fonts; a read-only table of computed H1 to H4, body and small sizes in px.
  5. Shape and spacing: radius (segmented, each option with a tiny sample); border width; shadow; density.
  6. Buttons: style, size, uppercase, hover; a 'Button lab' with four samples (default, hover, focus, disabled) using forced-state classes. No icons and no arrows.
  7. Forms: input style and size; a 'Form lab' with a mini login form and a checkbox 'Show error state'.
  8. Layout: header style, sticky toggle, max width, footer columns.
F.4 Every control writes only valid values from the lists in Spec 1. The only free numeric inputs are base size (14 to 20), angle (0 to 360 step 5), stop positions (0 to 100) and counts. Each is limited by the control and validated again by Zod on commit.

G. KEYBOARD AND SCREEN READERS
Tab order: top bar, shelf, canvas, inspector, issues strip. Canvas blocks are focusable in page order. Enter selects; Arrow Up and Down move the selection; Alt plus Arrow Up or Down reorders; Delete removes (with an Undo toast); Escape deselects; the key A focuses the shelf 'Add' for the selected position. Ctrl or Cmd plus Z undoes and with Shift redoes. Announce every action through one aria-live region ('Hero moved up. Position 2 of 5.', 'Header added.', 'Primary colour changed to #1F4D3A.'). Drag is never required for any task.

H. STATE AND COMMIT PIPELINE (this is what keeps it fast)
H.1 State: a Zustand slice 'design' with its own persist key 'rhea-design-v1', version 1, a migrate function that discards unknown versions, and partialize to the DesignDoc only. History is never persisted.
H.2 Token to CSS variable mapping, set on the canvas root: --d-primary, --d-secondary, --d-accent, --d-bg, --d-surface, --d-text, --d-muted, --d-border, --d-on-primary, --d-on-secondary, --d-on-accent, --d-font-heading, --d-font-body, --d-size-body, --d-size-small, --d-size-h1 to --d-size-h4, --d-weight-heading, --d-line, --d-track-heading (-0.02em for tight, 0 for normal), --d-radius, --d-border-w, --d-shadow, --d-unit, --d-max, --d-gradient. Discrete structural tokens use data attributes on the same root: data-btn-style, data-btn-size, data-btn-upper, data-btn-hover, data-input-style, data-input-size, data-header, data-sticky, data-gradient-on (a comma list of the usedOn values). CSS selectors on these attributes style the blocks. A token change never re-renders a block.
H.3 A control change flows like this. (1) On the input event, write the CSS variable or data attribute directly on the canvas root, batched in one requestAnimationFrame. (2) On change, pointerup, blur, or 150 ms after the last keystroke, dispatch exactly one store action: an immutable update, set the touched flag, push one history entry (repeated edits of the same key within 1000 ms coalesce into one). (3) A store subscription outside React persists to localStorage, debounced 500 ms, and refuses to write if the serialised size is over 200 KB (then show 'Design is too large to save. Remove a piece.' and block adding). (4) Design checks run in requestIdleCallback, debounced 300 ms.
H.4 Text and structure edits (block props, add, remove, reorder) update the store and re-render only the changed block (React.memo with block reference equality).
H.5 Undo and redo: history is an array of previous DesignDoc references (structural sharing keeps it cheap), at most 50 entries. It affects only the design, never answers. After undo, restore the selection if the block still exists.

I. ISSUES STRIP
Counts, each with an icon and a word: Contrast problems; Text too small (computed size under 14px); Unfilled sockets; Differences from your answers; Text limits reached. Clicking an item jumps to the control or block. Mismatch items offer 'Open question' and 'Ignore this'. Checks inform but never block saving.

J. EXPORTS (all client-side, nothing is uploaded)
design.json (the validated DesignDoc); tokens.css (a :root block of every --d- variable with comments); design-summary.md (human-readable, same content as the brief section); 'Download picture' (PNG of the current page, using a dynamic import of html-to-image only on click, with a loading state and a 3 second timeout); 'Copy CSS variables'. There is no import in the normal UI; a dev-only menu may open a design.json, validate it with Zod and list the errors.

K. LIMITS AND VALIDATION
Pages 8; pieces per page 20; sockets 20; same block type per page 6 (header, hero and footer 1); every text prop uses the maximum from Spec 1; list editors respect their minimum and maximum; document size 200 KB. All text is trimmed, stripped of control characters, and rendered as escaped text, never as HTML. Unknown props are stripped on load. An invalid document on load is rejected with a readable message and the app offers 'Start from my answers'. Never eval, never innerHTML, no external images, no iframes, no network requests from the Studio.

L. ACCESSIBILITY
Every status uses a word and an icon; contrast badges use words. Focus rings are visible in the chrome. The canvas has role='region' and aria-label 'Page preview: <page name>'. The selected block has aria-current. Respect prefers-reduced-motion by removing the slide and the pulse. Touch targets in the chrome are at least 44px. The Studio works at 200 percent zoom.

M. OUT OF SCOPE (do not build)
Image, video or font upload; custom CSS or HTML; free positioning or resizing of elements; animation settings; a dark mode switch for the client's site; real authentication, payments or email; multi-user editing; AI-generated designs; a block marketplace; version history beyond undo.

P. PERFORMANCE RULES AND BUDGETS (judges will use this; it must feel instant)
P.1 Code splitting: app/studio/page.tsx is a small server component that loads StudioClient with next/dynamic and ssr false. Studio code, block components and checks must not be in the main bundle. Prefetch on hover or focus of the entry buttons.
P.2 No new npm packages. Use the native colour input, native HTML5 drag and drop, and CSS for gradients. html-to-image (already used by the Download picture button) is imported dynamically on click only.
P.3 Theme through CSS variables set imperatively (section H). No block re-renders on a token change. In test builds each block root carries data-render-count so tests can prove it.
P.4 Memoise block components with React.memo and stable props. Use selectors so each component subscribes to the smallest slice. The canvas never subscribes to the whole document.
P.5 Off-screen blocks use content-visibility: auto with contain-intrinsic-size: auto 400px, except the selected block.
P.6 No backdrop-filter, no CSS filters on the canvas, no shadows beyond the three values in Spec 1, no animated gradients, no looping animation anywhere in the Studio. Animate only transform and opacity.
P.7 Fonts load only when used (Spec 1, section 5.1). The picker never renders each option in its own font.
P.8 No images anywhere. All imagery is CSS boxes.
P.9 Debounce persistence (500 ms), checks (300 ms) and text commits (150 ms). Coalesce slider drags into one history entry. Never write to localStorage on every pointer move.
P.10 Mount only the active inspector tab and the open accordion section. The shelf has at most 14 rows and needs no virtualisation.
P.11 Pause the app's decorative background animation while the Studio is open and do not render it behind the canvas.
P.12 Guard memory: history at most 50, document at most 200 KB, and remove every listener, timer and observer on unmount.
P.13 Budgets (verified in Prompt 6): the Studio route adds at most 120 KB gzip of JavaScript over the main bundle (read from the next build output); ready to use within 2.5 s under a 4x CPU slowdown; input latency (INP) at most 200 ms for any control; dragging a slider or colour picker holds 55 fps or better with 20 pieces on the page; no task longer than 50 ms during a drag; heap growth under 20 MB after 200 edits.
P.14 The rest of the site must not slow down: the Studio's store and persistence are isolated from the other slices, and opening and closing the Studio leaves no listeners, timers or observers behind.