# Rhea — Complete Project Description

**Receipts for every requirement**  
Built by Team Zenin: Chandan, Raziq G. S., and Vishal Gowda R.

## 1. Executive Summary

Rhea is a trust-focused web application that turns vague freelance project requests into evidence-backed, editable briefs. It is designed for clients, freelancers and small teams who need to agree on scope before work begins.

The central problem is that informal project requests often omit essential details. Words such as “modern”, “quickly”, “simple” or “responsive” may mean different things to different people. If a freelancer fills those gaps without clearly identifying the assumptions, both sides can end up with incompatible expectations.

Rhea addresses this by separating what the client actually said from what remains unclear or missing. It produces:

- An exact-phrase review of the original request
- Confirmed, unclear and missing classifications
- Prioritised consequence-aware questions
- A client-confirmed editable brief
- A deliverables checklist
- A decision record
- Optional share and delivery-check features

Rhea never silently converts a guess into a confirmed requirement.

## 2. The Problem

Freelancers commonly receive requests through chat, email or freelance marketplaces. Typical requests leave out:

- Number of pages
- Required features
- Preferred visual style
- Deadline
- Budget
- Content responsibility
- Image or media responsibility
- Mobile requirements
- Hosting responsibility
- Payment or checkout features
- Definition of done

A mistake discovered after work begins is expensive. It can create rework, underpricing, scope creep and disputes. Rhea moves clarification earlier in the process, before a quote or work commitment is made.

## 3. Solution Principles

### Rules decide, the interface explains

The rules engine is responsible for classification. It cannot invent a quote or change a label because of persuasive AI wording.

### Every claim has a receipt

Where a requirement is confirmed or unclear, Rhea records the exact text, starting character offset and ending character offset in the original request.

### Unknown is never assumed

If Rhea cannot confidently match a request to a checklist topic, it becomes missing. This may create an unnecessary question, but it will not wrongly treat unknown information as fact.

### People confirm

An AI suggestion or recommended answer remains a suggestion until the client accepts it. It does not enter the brief as a confirmed fact automatically.

### Cost remains relative

Rhea can explain that an option may take more or less time or work and label the relative cost effect. It does not quote a final price.

## 4. Team Roles

### Chandan

Chandan is responsible for:

- Rules engine implementation
- Shared TypeScript schemas
- Checklist and vague-term data
- Labelled test data
- Evaluation scripts
- Persistence and share state
- Verification and build checks

### Raziq G. S.

Raziq is responsible for:

- Next.js application structure
- Authentication interfaces
- Editorial notebook design system
- Paste, review, decide and brief screens
- Framer Motion animations
- Three.js visual elements
- Optional Claude question rewording

### Vishal Gowda R.

Vishal supports:

- Problem and competitor research
- Request collection
- Independent consequence review
- Microcopy
- Demo script
- AI-use disclosure
- Final verification records

## 5. Complete User Workflow

### Step 1: Sign in

A user enters Rhea through a demo or credential-based authentication screen. The available demo roles are Freelancer and Client.

Authentication uses HMAC-SHA256 signed session cookies. Session information is handled through dedicated API routes. The application does not require a database for normal brief creation.

### Step 2: Choose the project type

The user chooses one of:

- Website
- Logo and branding

The project type determines which checklist is used.

### Step 3: Paste the raw request

The user pastes a project request into a large text area. Rhea allows up to 8,000 characters and displays the character count.

The paste screen includes sample requests for:

- A vague website request
- A fairly clear website request
- A request containing negations

The text is kept as the exact source document. It is not trimmed or rewritten before analysis because quote offsets must remain accurate.

### Step 4: Run analysis

Rhea segments the text and applies the rules engine. The result is a list of items labelled confirmed, unclear or missing.

For each topic, Rhea identifies:

- Topic identifier
- Human-readable topic name
- Label
- Exact quote, when applicable
- Plain-language reason
- Priority
- Whether it blocks work

### Step 5: Review receipts

The review view presents:

- The original text on the left
- Analysed item cards on the right
- Confirmed items in green
- Unclear items with a gold or soft-gold wavy underline
- Missing items in a coral-toned status style
- Count-up totals for all three labels
- Exact quote offsets
- A reason for each label

Confirmed cards can highlight their source text. Hovering highlighted text can highlight the matching item card. Cursor and card interactions make the relationship between evidence and classification visible.

### Step 6: Answer questions

Rhea presents one open question at a time. Questions are ordered by priority and whether they block work.

A question contains:

- A plain-language question
- Why the topic matters
- Option A
- Option B
- Time consequence
- Work consequence
- Relative cost consequence
- A custom-answer field
- A recommendation action
- A decide-later action

The user may:

- Choose Option A
- Choose Option B
- Enter a custom answer
- Accept a recommendation
- Leave the topic unresolved

### Step 7: View the decision board

The decision board represents every analysis topic as a socket.

A socket is:

- **Snapped:** confirmed from the original request or confirmed answer
- **Half fitted:** unclear or suggested but not accepted
- **Empty:** missing and unanswered

The board includes:

- A visual puzzle grid
- Status words and icons
- A list view fallback
- Question opening by socket interaction
- An append-only decision timeline
- Keyboard and screen-reader support

A changed mind never rewrites the earlier decision. Rhea appends a new entry describing the state change, source and timestamp.

### Step 8: Generate the brief

Rhea builds a structured brief from confirmed details only.

A brief section can originate from:

- A client quote
- A confirmed answer
- A custom answer
- TBC status

Unresolved sections remain editable but remain visibly marked **To be confirmed**.

### Step 9: Edit and export

The final brief is editable in text areas. Rhea provides:

- Copy open questions as email format
- Copy open questions as chat format
- Copy open questions as a list
- Copy the brief as Markdown
- Download a Markdown file
- Download JSON state
- Copy a share link
- Print or save a PDF

## 6. Rules Engine

The rules engine is implemented in `lib/engine/` and is completely independent of UI and network operations.

### Core modules

- `segment.ts`: sentence segmentation that preserves character offsets
- `analyze.ts`: topic matching, vagueness detection and negation handling
- `questions.ts`: consequence-aware question generation
- `brief.ts`: confirmed-only brief generation
- `text.ts`: question formatting for email, chat and list formats
- `index.ts`: public engine exports

### Engine inputs

```ts
analyze(text: string, projectType: 'website' | 'branding')
```

### Engine outputs

```ts
Analysis {
  text: string;
  projectType: 'website' | 'branding';
  items: Item[];
}
```

### Label types

- `confirmed`
- `unclear`
- `missing`

### Quote invariant

For every confirmed or unclear item containing a quote:

```text
originalText.slice(quote.start, quote.end) === quote.text
```

This invariant prevents generated claims from drifting away from the client’s actual wording.

### Segmentation

Rhea uses `Intl.Segmenter` where supported and falls back to regular-expression segmentation in older browsers. The exact normalised analysis string is displayed in the left-side review view so offsets remain aligned with what the user sees.

### Negation handling

Negations are explicitly identified. For example, “no blog” does not mark the blog topic confirmed as included. The negative intent remains visible so Rhea can state that the client said they do not want a blog.

### Unknown information

If Rhea does not recognise a phrase, it does not promote it to confirmed. Unknown topics become missing and are added to the question flow.

## 7. Checklist Data

Checklist data is stored in JSON files:

- `data/website.json`
- `data/branding.json`
- `data/vague.json`

### Website checklist examples

- Navigation menu
- Number of pages
- Contact form
- Mobile-responsive layout
- Content ownership
- Media ownership
- Blog or news section
- Payment or checkout capability
- Online shop
- CMS or administration
- Budget
- Deadline
- Visual style

### Branding checklist examples

- Brand purpose
- Target audience
- Logo format
- Number of concepts
- Revisions
- Colour direction
- Typography direction
- File formats
- Usage rights
- Delivery deadline

Every checklist topic includes patterns, negations, question wording, impact options, priority and verification status.

## 8. Consequence-Aware Question System

Every question offers two hand-written options. Each option contains:

- Title
- Relative time effect
- Relative work effect
- Relative cost effect

Costs are deliberately non-monetary. Rhea does not estimate a final commercial rate or represent its output as a quote.

The LLM never writes the consequence data. Claude may reword the question or option titles only.

### Suggestion lifecycle

1. Rhea recommends an option.
2. Rhea stores a suggested answer.
3. Rhea marks it as suggested and not confirmed.
4. The user can accept or change the suggestion.
5. The brief receives the value only after acceptance.

## 9. Optional Claude Integration

The question route at `app/api/questions/route.ts` uses Claude only when an API key is configured.

Claude is instructed to:

- Rephrase warm, plain-language wording
- Preserve the meaning of hand-written options
- Add no facts
- Add no prices
- Add no currency amounts
- Add no new consequences
- Return raw JSON only

Rhea validates the response with Zod before using it.

If the API key is missing, Claude fails, JSON is invalid or the request exceeds timeout, Rhea silently continues with engine-generated question text.

The question route has a short timeout and never blocks the UI.

## 10. Privacy and Redaction

Before request-related content is sent to Claude, Rhea applies pattern-based redaction.

The redaction module hides:

- Email addresses
- International and local-looking phone number patterns

The replacements are visible markers such as:

- `[email]`
- `[phone]`

Redaction does not reliably detect:

- Names
- Physical addresses
- Informal identifiers
- All possible international phone formats

This limitation is disclosed in the application and documentation.

## 11. Authentication and State

Rhea uses signed cookie sessions and does not require a database for normal operation.

Zustand stores:

- Text
- Project type
- Analysis
- Answers
- Current step
- Hovered item
- Brief edits
- Reworded questions
- Change requests
- Decision log

Zustand persist middleware keeps the workflow state in browser local storage. The analysis is recomputed after reload because it is deterministic and should not be stored as a stale fact.

The persisted state is versioned and only includes the data needed to restore and share the flow.

## 12. Shareable Briefs

Rhea serialises the minimum state required to reconstruct a brief:

```text
{
  v: 1,
  projectType,
  text,
  answers,
  briefEdits,
  changeRequests
}
```

The state is compressed using `lz-string` and placed in the URL hash:

```text
/b#d=encoded-data
```

### Privacy property

The URL hash is not sent to the server. The read-only brief is decoded entirely by browser JavaScript.

### Limitations

The link contains the request text. It should not be shared publicly or through untrusted channels.

Links exceeding approximately 6,000 encoded characters are treated as too long for convenient chat sharing. Rhea offers JSON export and import as a fallback.

### Read-only brief route

The `/b` route:

- Reads the URL hash
- Validates the version
- Validates the Zod schema
- Recomputes the analysis
- Rebuilds the brief
- Shows corrupt and truncated-link error states
- Supports print/save PDF

## 13. Change-Request Panel

Change requests are intentionally separate from the original agreed brief.

A change request contains:

- Identifier
- Title
- Description
- Optional mapped topic
- Hand-written impact
- Status
- Client agreement details
- Freelancer agreement details
- Timestamp

### Statuses

- Proposed
- Agreed
- Declined

A request becomes agreed only when both sides provide typed names. There is no live account-based signature or server authentication.

Rhea labels this control honestly as:

> Recorded agreement (no accounts)

Agreed changes appear in a separate **Changes since agreement** section and final record. They are never silently merged into the original brief sections.

## 14. Decision Log

The decision log is append-only.

Each event contains:

- Topic identifier
- Previous state
- New state
- Source
- Timestamp

Supported sources are:

- `client`
- `custom`
- `accepted-suggestion`

This preserves an explanation of how each scope decision was made.

## 15. Delivery Check

The optional delivery checker is feature-flagged with:

```text
NEXT_PUBLIC_ENABLE_DELIVERY=true
```

It is designed to verify the structure of a single HTML file, not the quality or real function of a website.

### Input

- Accepts a `.html` file
- Rejects files larger than 2 MB
- Reads the file with `FileReader`-style browser APIs

### Rendering

The submitted HTML is rendered in an iframe with:

```text
sandbox="allow-scripts"
```

The sandbox does not include:

- `allow-same-origin`
- `allow-top-navigation`
- `allow-popups`
- `allow-forms`

### CSP

The HTML receives a restrictive Content Security Policy that disables outbound connections and form submission while allowing inline styles and scripts.

### Inspector inventory

After loading, Rhea injects an inspector script that identifies:

- Navigation
- Headers
- Footers
- Main elements
- Sections
- Headings
- Links
- Buttons
- Forms
- Inputs
- Textareas
- Select controls
- Images
- Videos
- Iframes
- Canvases

It reports a short text excerpt, tag, optional href, input type, name and container location.

### Message security

Child-to-parent messages must:

- Come from the iframe’s own content window
- Match the Zod inventory schema
- Use the `rhea-inspector` source marker

Unexpected messages are ignored.

### Deterministic checks

Rhea can check:

- Navigation presence
- Contact form structure
- Email and message fields
- Submit controls
- Viewport metadata
- Blog or news keywords
- Cart or payment keywords
- Basic visible page evidence

### Verdicts

Delivery results use:

- Found
- Partly found
- Not found
- Could not check

A found verdict means a matching structural element exists. It does not mean the element works, is visually correct or passes quality review.

### Highlighting

Hovering or focusing a delivery result sends a highlight command to the inspector. The inspector draws an outline around matching elements without editing the submitted page’s own CSS permanently.

### Malicious fixture handling

The delivery implementation is tested against an HTML fixture that attempts:

- Parent-document access
- Top-level navigation
- Local storage access
- Cookie access
- Network fetches
- Pop-ups
- Automatic form submission

Such access is blocked by the sandbox and restrictive page policy.

### Known delivery limitations

- Backend-dependent pages may not run
- Build steps are not executed
- External JavaScript may be blocked
- Structure is not quality
- Submissions are not guaranteed to be fully functional
- ZIP support is optional and may be cut

## 16. Final Record

The final record combines:

- Brief sections
- Confirmed deliverables checklist
- Decision log
- Change requests
- Recorded agreements
- Delivery results

It can be copied as Markdown or printed using the browser’s print stylesheet.

Print styles:

- Hide buttons and navigation
- Use a white background
- Avoid splitting sections
- Preserve full receipts

## 17. UI and Design System

Rhea uses an editorial notebook visual style.

### Palette

- Forest Green: `#1F4D3A`
- Deep Forest: `#14352A`
- Cream: `#F7F1E3`
- Soft Cream: `#EFE6D0`
- Coral: `#FF6F59`
- Gold: `#D9A441`

A darker coral is used for small text where contrast requires it:

- Accessible coral text: `#B8432F`

Coral and gold are primarily fills, borders, underlines or icons. Deep forest text is kept on top of them to improve readability.

### Fonts

- Fraunces: headlines
- DM Sans: interface and body text
- JetBrains Mono: receipts and technical labels
- Caveat: sparse handwritten margin comments

### Motion

The interface includes:

- Word-by-word split text reveals
- Card stagger animations
- Count-up summary numbers
- Receipt highlight sweeps
- Cursor-following tooltips
- Decision progress motion
- Board state transitions

Framer Motion respects reduced-motion preferences.

## 18. Technology Stack

### Runtime and framework

- Next.js 16
- React 19
- TypeScript
- Node.js

### Styling and UI

- Tailwind CSS
- Framer Motion
- Lucide icons
- Three.js
- Next font integration

### State and validation

- Zustand
- Zustand persist middleware
- Zod

### AI

- Anthropic Claude SDK
- Optional API key
- Engine-based fallback

### Sharing and delivery

- `lz-string`
- JSZip-ready browser delivery support
- Browser sandboxed iframe
- Print CSS

### Testing

- Vitest
- Fast-check
- Testing Library
- MSW
- Playwright
- Axe
- ESLint
- Prettier
- TypeScript strict mode

## 19. API Routes

### `/api/auth/login`

Creates or validates the demo login session and sets the signed authentication cookie.

### `/api/auth/logout`

Clears the signed authentication cookie.

### `/api/auth/session`

Returns the current authenticated user for the application.

### `/api/questions`

- Validates a question payload
- Redacts private-looking values
- Calls Claude when configured
- Validates and sanitises the response
- Falls back to original engine data
- Uses a timeout

### `/api/audit`

- Validates submitted brief items and page inventory
- Calls Claude only for fuzzy matching
- Rejects invented element IDs
- Drops invalid IDs
- Forces not-found results when no valid ID remains
- Falls back safely on missing keys or timeout

## 20. Security Controls

Rhea implements or documents:

- HMAC-signed sessions
- X-Content-Type-Options security header
- Referrer-Policy header
- Permissions-Policy header
- Restrictive iframe sandbox
- Strict iframe message source checks
- Zod response validation
- API body length limits
- Request timeout handling
- Email and phone redaction
- No server database for normal brief state
- No request text logging
- Production environment-based API keys
- `.env.local` exclusion from version control

API request and response handling should also use:

- A per-IP best-effort rate limit
- Anthropic spend caps
- Dependency audits
- Key rotation if credentials appear in repository history

## 21. Testing Strategy

Rhea uses several test layers.

### Static tests

- Strict TypeScript
- ESLint
- JSX accessibility rules

### Unit tests

- Engine labels
- Quote offsets
- Brief builder
- Board derivation
- Change impacts
- Delivery checks
- Redaction
- Authentication

### Property tests

- Random-string quote invariant
- Share state round trips

### Evaluation tests

The evaluation suite loads `tests/requests.json` and compares every labelled topic against the engine.

Current intended gate:

```text
30 requests
152 topic checks
152 matches
0 wrongly confirmed items
```

The eval script exits with a failure if wrongly confirmed items exist.

### Component tests

Component tests should verify:

- Suggestions never become facts
- Socket interaction opens questions
- Changed decisions append log entries
- Share error states are friendly
- Brief unresolved values remain unresolved

### API tests

MSW tests should cover:

- Missing API key
- Invalid JSON
- Invalid response schema
- Invented element IDs
- Timeout
- Fallback behaviour

### End-to-end tests

Playwright scenarios cover:

- Golden paste-review-decide-brief flow
- No-blog negation
- No API key
- Offline demo mode
- Suggested-answer behaviour
- Share links in a fresh context
- Keyboard-only navigation
- Mobile viewport overflow
- Delivery fixtures
- Malicious iframe containment

### Accessibility tests

Axe and manual testing cover:

- Serious and critical violations
- Keyboard navigation
- Focus visibility
- Status words and icons
- Zoom to 200 percent
- Screen-reader labels
- Mobile layout

## 22. Independent Verification Matrix

The project records evidence for several major claims.

### Every claim has a receipt

Evidence:

- Quote offset property tests
- Browser hover checks
- Manual verification of random items

### Unknown is never assumed

Evidence:

- Evaluation gate
- Independent new-request labelling
- Missing fallback behaviour

### LLM cannot mark confirmed

Evidence:

- LLM response schemas contain no label field
- Labels are assigned in `lib/engine`
- Accepted answers are the only answer path

### Suggestions are not facts

Evidence:

- Component and end-to-end tests
- Manual Recommend/Accept scenario

### Brief only uses confirmed details

Evidence:

- `buildBrief` unit tests
- Markdown and screen comparison

### Consequence text is reviewed

Evidence:

- Human-verification status in data
- Independent second-person review

### Data stays in the browser

Evidence:

- No normal database
- Stateless route handlers
- Share hash route
- No server payload persistence

### Delivery cannot invent features

Evidence:

- Element IDs must exist in inventory
- Invented IDs are dropped
- Missing valid IDs force not-found

## 23. Deployment

### Local setup

```bash
npm install
npm test
npm run eval
npm run typecheck
npm run lint
npm run verify
npm run dev
```

### Environment variables

```env
ANTHROPIC_API_KEY=optional-secret-key
ANTHROPIC_MODEL=optional-model-name
AUTH_SECRET=random-production-secret
NEXT_PUBLIC_ENABLE_DELIVERY=true
```

The API key must not be exposed in browser code or committed to Git.

### Production build

```bash
npm run build
npm start
```

### Vercel deployment

1. Push the repository to GitHub.
2. Import the project into Vercel.
3. Set production environment variables.
4. Redeploy after environment changes.
5. Test preview and production URLs.
6. Test the no-API-key path.
7. Test the application on a phone through mobile data.

## 24. Demo and Release Safety

A demo should include:

- A worked example with menu and contact form
- A negation such as “no blog”
- One receipt hover
- One recommendation left unaccepted
- A brief with unresolved fields
- A share link
- Optional delivery demo

A demo mode can load a cached scripted request and cached question rewrites so network failure does not break the rehearsal.

The team should keep:

- A local build running on the laptop
- A backup screen recording
- Good and incomplete HTML fixtures
- A timer-controlled demo script
- A rehearsal log

## 25. Known Limitations

Rhea has the following explicit limitations:

- English-language rules are the primary implementation target.
- The rules engine may ask unnecessary questions but should fail safe rather than wrongly confirm.
- Pattern-based redaction does not detect names or addresses.
- Share links contain request text.
- Agreements are recorded names and timestamps, not authenticated co-signatures.
- No live two-party sync exists.
- Delivery checks structure, not quality or functional correctness.
- Backend-dependent pages may not render.
- Browser rendering cannot guarantee full HTML, script or network behaviour.
- The delivery checker is not a substitute for manual website QA.
- Zipped HTML delivery support is optional.

## 26. Priority and Cut Line

The remaining-work guide defines Rhea’s priority order:

1. Core flow
2. Evaluation gate
3. Accessibility
4. Deployment
5. Share link and final record
6. Decision board
7. Change-request panel
8. Single-HTML delivery check
9. ZIP support
10. Wireframe preview
11. Style picker

A broken new feature must not displace the reliability of the core.

## 27. Final Definition of Done

Rhea is complete when:

- `npm run verify` passes on the exact deployed commit
- The eval gate reports zero wrongly confirmed items
- The worked example produces expected labels
- The app works without an Anthropic API key
- Axe reports no serious or critical violations
- Share links work in fresh browser contexts
- Corrupt links fail gracefully
- The board supports keyboard operation
- Suggestions remain non-factual until accepted
- Delivery is passing or clearly switched off
- No API key is exposed in the repository or built client
- README and limitation disclosures are current
- The AI-use log is current
- The demo is rehearsed
- A backup video exists
- The production URL works on mobile data

## 28. Project Assessment

Rhea’s strongest value is not AI-generated prose. It is the separation of facts, uncertainty and decisions.

The rules engine provides explainable evidence. The LLM provides warm wording but no authority over classification or consequences. The brief records exact source quotes and accepted decisions. Unresolved fields remain conspicuous rather than being quietly filled.

The resulting tool addresses one of the most expensive problems in freelance work: misaligned scope discovered after work starts.
