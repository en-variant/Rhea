RHEA STUDIO SPEC 1: PRINCIPLES, DATA MODEL, CATALOGUES

1. PRINCIPLES
1.1 The Studio is a closed system. Every control is a fixed list, a fixed range or a validated hex colour. There is no free CSS, HTML, URL, image, video, font upload or script anywhere. If something is not listed in this spec, do not build it and do not invent it. If the spec is unclear, stop and ask.
1.2 The Studio is a design reference, not a site builder. Everything it produces is labelled: 'Design reference made by the client. Your freelancer builds the final site.' Forms, login, register, cart and newsletter are demo only and never send or store anything.
1.3 Two visual layers. The Studio chrome (top bar, shelf, inspector, issues strip) always uses Rhea's own colours and fonts and never changes. Only the canvas uses the client's tokens, through CSS custom properties prefixed --d- and scoped to the canvas root element. Never leak --d- variables to the chrome.
1.4 The Studio never changes the client's answers. It reads them. Differences are shown and the client chooses.
1.5 Seeded values are starting points. They become the client's decisions only when the client presses Save design. Token groups the client never touched are reported as 'starting point' in the brief.
1.6 No invented content. Default text comes only from section 6. Never write claims, business facts, prices, testimonials or names the client did not provide. The business name comes only from the signed-in profile's business field, otherwise the text 'Your site name'.
1.7 Performance is a requirement. See Spec 2, section P.
1.8 Accessibility: every status has a word and an icon; every action works by keyboard; drag-and-drop is never the only way; respect prefers-reduced-motion.

2. DESIGNDOC (Zod, .strict() on every object, version field)
DesignDoc:
- v: literal 1
- seed: { hash: string, at: ISO string, notes: string[] (max 30, each max 140) }
- tokens: Tokens (section 3)
- touched: { colors, gradient, typography, shape, buttons, inputs, layout }, all booleans (false = still a starting point)
- pages: Page[] (min 1, max 8)
- activePageId: string (must exist in pages)
- sockets: Socket[] (max 20)
- ignoredMismatches: string[] (max 20, each 'topicId:kind')
- savedAt: optional ISO string (set by Save design)
Page: { id: 'p_' + 8 lowercase alphanumerics, name: 1 to 24 characters, blocks: Block[] (max 20) }
Block: { id: 'b_' + 8 lowercase alphanumerics, type: BlockType, variant: one of the variants allowed for that type, props: only the whitelisted props for that type (section 6), fromTopicId?: string, starter?: boolean }
Socket (a dashed 'not decided yet' slot, not a block): { id: 's_' + 8 chars, topicId: string, label: 1 to 40 chars, accepts: BlockType[] (min 1), pageId: string, afterBlockId: string or null }
IDs come from one function newId(prefix) in lib/studio/ids.ts using crypto.getRandomValues. Never Math.random.
Names are trimmed, internal whitespace collapsed, control characters removed. Duplicate page names get ' 2', ' 3' appended. An empty page name reverts to the previous name.

3. TOKENS (every field required; values outside the lists are rejected, never silently clamped: the UI shows an inline error and keeps the previous value)
colors: primary, secondary, accent, background, surface, text, muted, border. Each is '#RRGGBB' uppercase. Input '#RGB' is expanded; lowercase is uppercased; anything else is invalid.
gradient: enabled (boolean); kind 'linear' | 'radial'; angle integer 0 to 360 in steps of 5 (used only for linear, always stored); stops: 2 or 3 items { color: hex, pos: integer 0 to 100 }, sorted ascending with distinct positions; usedOn: any of 'hero', 'primaryButton', 'header', 'ctaBanner' (no duplicates; ignored when enabled is false).
  CSS value: linear: linear-gradient(<angle>deg, <color> <pos>%, ...); radial: radial-gradient(circle at center, <color> <pos>%, ...).
typography: headingFont FontId; bodyFont FontId; baseSize integer 14 to 20; scaleRatio 1.125 | 1.2 | 1.25 | 1.333; headingWeight 500 | 600 | 700 | 800; lineHeight 1.4 | 1.5 | 1.6; headingTracking 'tight' | 'normal'.
shape: radius 0 | 4 | 8 | 12 | 16 | 24 | 999; borderWidth 0 | 1 | 2; shadow 'none' | 'soft' | 'medium'; density 'tight' | 'normal' | 'airy'.
buttons: style 'solid' | 'outline' | 'soft'; size 'sm' | 'md' | 'lg'; uppercase boolean; hover 'darken' | 'lift' | 'none'.
inputs: style 'outlined' | 'filled' | 'underlined'; size 'md' | 'lg'.
layout: headerStyle 'plain' | 'solid' | 'transparent'; headerSticky boolean; maxWidth 960 | 1120 | 1280; footerColumns 1 | 2 | 3.

4. DERIVED VALUES (pure functions in lib/studio/derive.ts, never stored, unit-tested)
- Type scale: body = baseSize; h4 = round(base x ratio); h3 = round(base x ratio^2); h2 = round(base x ratio^3); h1 = min(64, round(base x ratio^4)). Small text = max(12, round(base x 0.875)).
- Spacing unit = 8px x (tight 0.75, normal 1, airy 1.35). Section vertical padding = 6 units. Gap = 3 units. Card padding = 3 units.
- Shadows (the only allowed values): none = none; soft = 0 1px 2px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.06); medium = 0 2px 4px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.10). No blur above 24px.
- onPrimary, onSecondary, onAccent: whichever of #FFFFFF and #111111 has the higher contrast against that colour. Body text colour on the page is tokens.colors.text.
- contrast(a, b): WCAG relative luminance formula, in lib/studio/contrast.ts.
- Pill radius is 999px.

5. CATALOGUES
5.1 Fonts (closed FontId list). Fields: id, label, stack, allowedAs.
  fraunces | Fraunces | 'Fraunces', Georgia, serif | heading
  playfair | Playfair Display | 'Playfair Display', Georgia, serif | heading
  dmSerif | DM Serif Display | 'DM Serif Display', Georgia, serif | heading
  poppins | Poppins | 'Poppins', system-ui, sans-serif | heading and body
  montserrat | Montserrat | 'Montserrat', system-ui, sans-serif | heading
  spaceGrotesk | Space Grotesk | 'Space Grotesk', system-ui, sans-serif | heading
  dmSans | DM Sans | 'DM Sans', system-ui, sans-serif | heading and body
  inter | Inter | 'Inter', system-ui, sans-serif | heading and body
  sourceSans3 | Source Sans 3 | 'Source Sans 3', system-ui, sans-serif | body
  lora | Lora | 'Lora', Georgia, serif | heading and body
  systemSans | System sans | system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif | heading and body
  systemSerif | System serif | Georgia, 'Times New Roman', serif | heading and body
  Loading: lib/studio/fonts.ts uses next/font/google with subsets ['latin'], display 'swap', preload false, and only the weights or variable axes needed. DM Sans and Fraunces are already loaded by the app, so reuse them and never load a family twice. Every stack ends in a system fallback. The font picker lists names in the Studio's own UI font. Only the specimen box is drawn in the chosen font, so opening the list never downloads every font.

5.2 Palettes (8). Role order: primary, secondary, accent, background, surface, text, muted, border.
  Forest and cream: #1F4D3A, #2F6B52, #D9553F, #F7F1E3, #FFFFFF, #14352A, #5B6B63, #D8CFB8
  Ocean: #0B5FA5, #0E7C86, #F2A541, #F5F9FC, #FFFFFF, #12263A, #5A6B7B, #D5E1EA
  Sunset: #C2410C, #9A3412, #F59E0B, #FFF7ED, #FFFFFF, #2B1B12, #7A6354, #F1D9C4
  Midnight: #4F46E5, #6366F1, #22D3EE, #0F172A, #1E293B, #F1F5F9, #94A3B8, #334155
  Blush: #BE185D, #9D174D, #F472B6, #FFF1F2, #FFFFFF, #3B0A1F, #7F5A6B, #FBD5DC
  Mono: #111827, #374151, #EF4444, #FFFFFF, #F9FAFB, #111827, #6B7280, #E5E7EB
  Lavender: #6D28D9, #7C3AED, #FBBF24, #FAF5FF, #FFFFFF, #2E1065, #6B5B8C, #E4D7F7
  Earth: #7C5C3B, #5E7B4F, #D97706, #FAF6EF, #FFFFFF, #2D2A26, #6F675C, #E3D9C6
  A unit test must check, for every palette, text on background >= 4.5, text on surface >= 4.5 and onPrimary on primary >= 4.5. If a preset fails, change the offending value by the smallest step that passes and note the change in a comment. Do not leave a failing preset.

5.3 Gradient presets (6): name, kind, angle, stops.
  Forest dawn: linear 135, #1F4D3A at 0, #2F6B52 at 100
  Ocean: linear 120, #0B5FA5 at 0, #0E7C86 at 100
  Sunset: linear 135, #F59E0B at 0, #C2410C at 100
  Aurora: linear 160, #4F46E5 at 0, #22D3EE at 100
  Blush: linear 135, #BE185D at 0, #F472B6 at 100
  Soft cream: radial, #FFFFFF at 0, #F7F1E3 at 100

5.4 Style starting points (map from the existing visual style question's options; look up the real option ids in data/website.json, never guess them)
  'Clean and minimal': palette Mono; gradient disabled; radius 8; borderWidth 1; shadow soft; density airy; headingFont inter; bodyFont inter; headingWeight 600; scaleRatio 1.2; baseSize 16; lineHeight 1.5; headingTracking normal; buttons solid md, not uppercase, hover darken; inputs outlined md; layout plain header, not sticky, maxWidth 1120, footerColumns 2.
  'Bold and expressive': palette Sunset; gradient preset Sunset enabled, usedOn hero and primaryButton; radius 4; borderWidth 2; shadow medium; density normal; headingFont montserrat; bodyFont dmSans; headingWeight 800; scaleRatio 1.333; baseSize 17; lineHeight 1.5; headingTracking tight; buttons solid lg, uppercase, hover lift; inputs filled lg; layout solid header, sticky, maxWidth 1280, footerColumns 3.
  Style unanswered, or answered with custom text: use the Clean and minimal values and add the seed note 'Style not decided: neutral starting point.'

6. BLOCK CATALOGUE
Common props on every block: background 'default' | 'surface' | 'primary' | 'gradient' (gradient is valid only while tokens.gradient.enabled is true) and spacing 'inherit' | 'tight' | 'airy'. Text colour on any background is always derived (onPrimary and so on), never chosen by the client.
Text props are plain text, trimmed, control characters removed, rendered escaped. Maximum lengths are given per prop. Empty text hides that element; never show an empty box.
Allowed default strings (use only these): headline 'Your headline goes here'; subtext 'A short line about what you do'; section heading 'Section heading'; body 'Replace this with a short paragraph about your business.'; button 'Get started'; feature title 'Feature title'; feature text 'A short description.'; site name 'Your site name'. The canvas shows the caption 'Example text. Edit it in the panel.'

TIER 1 BLOCKS
header (max 1 per page; when present it is first; added as a starter block on every page): variants simple | centered | withButton. Props: siteName (0 to 30), navStyle 'links' | 'dropdown' (dropdown shows the first 4 pages as links and the rest under 'More'), ctaLabel (1 to 20, withButton only, default 'Get started'). Navigation items are the page names in page order and cannot be edited here; rename pages instead. In Preview mode a link switches the page.
hero (max 1 per page): variants textOnly | centered | imageRight | imageLeft. Props: headline (0 to 80), subtext (0 to 200), primaryLabel (0 to 24), secondaryLabel (0 to 24; empty hides the button), imageRatio '4:3' | '1:1' | '16:9' (image variants only; renders a neutral box labelled 'Image').
text: variants single | twoColumn. Props: heading (0 to 60), body (0 to 600), align 'left' | 'center'.
features: variants cards | list | numbered. Props: heading (0 to 60), items: 2 to 6 of { title (1 to 30), text (0 to 100) }.
contactForm: variants basic | detailed. Props: heading (0 to 60), fields (ordered subset of name, email, phone, service, budget, message; basic is exactly name, email, message; detailed is 3 to 6 fields that must include email and message), submitLabel (1 to 20, default 'Send message'). Fixed labels: Name, Email, Phone, Service, Budget range, Message. Service and budget render as selects with the options 'Option 1', 'Option 2', 'Option 3'.
loginForm: variants card | split. Props: heading (0 to 40, default 'Sign in'), showRemember boolean, showForgot boolean, submitLabel (1 to 20, default 'Sign in'), altLabel (0 to 30, default 'Create an account'). Fields are fixed: Email, Password. Demo only.
footer (max 1 per page; when present it is last; added as a starter block on every page): variants simple | columns. Props: siteName (0 to 30), copyright (0 to 60, default empty). Column count comes from tokens.layout.footerColumns; column contents are placeholder bars, never invented links.

TIER 2 BLOCKS
registerForm: variants card | split. Props: heading (default 'Create your account'), fields (ordered subset of name, email, password, confirmPassword, phone; must include email and password), showTerms boolean, submitLabel (1 to 20, default 'Create account'). Demo only.
newsletter: Props: heading (0 to 60), buttonLabel (1 to 20, default 'Subscribe'). One Email field.
ctaBanner: Props: heading (0 to 80), subtext (0 to 160), buttonLabel (0 to 24). Background defaults to 'gradient' when enabled, else 'primary'.
gallery: variants grid3 | grid4. Props: heading (0 to 60), count 3 to 12, ratio '1:1' | '4:3' | '16:9'. Neutral image boxes only.
blogList: variants cards | list. Props: heading (0 to 60), count 2 to 6. Items read 'Post title' and 'A short summary.' with no dates.
shopGrid: variants grid3 | grid4. Props: heading (0 to 60), count 3 to 8, buttonLabel (0 to 24, default 'Add to cart'). Items read 'Product name' and 'Price'. Demo only; in Preview mode a click shows the inline text 'Demo only'.
Maximum of any one block type per page is 6, except where stated above.

7. SEEDING: seedFromAnswers(analysis, answers) in lib/studio/seed.ts. A pure function. Apply the steps in this order. Each rule that fires appends one string to seed.notes: 'Because you chose "<option title>" for <topic>: <what was added>'.
7.1 Look up real topic ids and option ids in data/website.json. Do not guess any id. Write what you found to docs/studio-mapping.md. If an expected topic does not exist, report it and skip its rule.
7.2 Tokens: apply the style starting point (5.4).
7.3 Pages (from the number of pages topic): one scrolling page gives 1 page; five pages gives 5; eight or more gives 8 (the cap). Names: engine-extracted page names if any (with their quote), otherwise 'Home' for the first page and 'Page 2' to 'Page N' for the rest. Never invent names such as About or Services.
7.4 Starter blocks on every page: header (simple) first, footer (simple) last. The first page also gets a hero (textOnly) after the header. Starter blocks are described to the client as 'Starting layout', not as answers.
7.5 Navigation topic: simple gives navStyle 'links'; dropdown and mega menu give 'dropdown' (for mega add the note 'Mega menu is shown as a dropdown in this reference'). Unanswered leaves 'links'.
7.6 Contact form topic: basic gives contactForm basic; detailed gives contactForm detailed with all six fields. Placed before the footer on the LAST page. Unanswered creates a Socket { label 'Contact form: not decided yet', accepts ['contactForm'], pageId: last page, afterBlockId: the block before the footer }.
7.7 Blog topic: simple gives blogList cards (count 3); categories and search gives blogList list (count 4); none adds nothing; unanswered creates a socket accepting ['blogList'] on the first page after the hero. Placed after the hero.
7.8 Shop topic: catalogue gives shopGrid grid3 with buttonLabel 'Request quote'; full shop gives shopGrid grid3 with buttonLabel 'Add to cart'; none adds nothing; unanswered creates a socket accepting ['shopGrid'] on the first page. Placed after the hero (after the blog block if both exist).
7.9 Accounts topic with id 'userAccounts': if it is missing from data/website.json, add it: question 'Will visitors need to sign up and log in?'; option A 'No, visitors just browse'; option B 'Yes, visitors create accounts'; follow the existing data structure, hoursVerified false, kind 'tradeoff', and write plain whatIsThis text. Option B adds pages named 'Login' and 'Register' (allowed because the client chose accounts), each with starter header and footer plus loginForm card or registerForm card (registerForm is a Tier 2 block: until it exists, put only the loginForm on 'Login'). If the page cap would be exceeded, put the forms on the last page. Option A adds nothing. Unanswered creates a socket accepting ['loginForm', 'registerForm'] on the last page.
7.10 No other topic has any visual effect. Do not add blocks for them.
7.11 seed.hash: a stable hash (djb2 over a JSON string) of [topicId, label, answer option id or custom text] for every topic, sorted by topicId.

8. COMPARE DESIGN TO ANSWERS: compareDesignToAnswers(doc, answers) returns Mismatch[]
Mismatch: { topicId, kind: 'missing_block' | 'extra_block' | 'count_differs' | 'unfilled_socket', expected: string, actual: string }.
For every answered topic that has a visual effect in section 7, check that the document contains the expected block type and variant or count; for answers of 'none', check that no such block exists. Unfilled sockets for unanswered topics are listed as 'unfilled_socket'. The Studio shows these in the Issues strip with 'Open question' (opens that question in Decide) and 'Ignore this' (stored in ignoredMismatches). It never edits answers or blocks automatically.