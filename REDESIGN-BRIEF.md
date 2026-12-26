# PatternDecoder — Redesign Brief

> **Superseded.** This brief describes the earlier symbol-reading app. The app was rebuilt as a
> document-comparison research tool; see `VISION.md` for the current design.

A handoff document for redesigning the PatternDecoder app. Read this before touching code.
It records what the app does, what the code already guarantees, and what a redesign is free
to change versus what it must preserve.

> See also `VISION.md` — the owner's answers from the vision interview, which refine and in
> places extend this brief (sharing, exports, uploads, map views, phasing).

---

## 1. What the app is

PatternDecoder is a research tool. A user names a motif — an agenda, an archetype, a symbol —
and the app produces an **evidence map**: the figures, works, institutions, events and branding
artefacts the motif moves through, connected by two distinct trails:

- **Documented lineage** — a dated, cited chain of origin or influence (e.g. a mark issued by
  one body and later adopted or reversed by another).
- **Visual comparison** — observable feature overlap between a branding artefact (logo,
  wordmark, mascot, packaging, thumbnail template) and a documented symbol, always stating
  what is shared *and* what differs.

A reading ends in a **verdict** on how close the branding actually comes to the documented
iconography: `no_resemblance` → `generic_motif` → `visual_echo` → `notable_overlap`.

The app's editorial stance is load-bearing, not decoration: resemblance is not association.
The interface must keep observation separate from inference, and must never present a
resemblance as proof of intent, membership or conduct.

**Audience:** researchers and readers who want to inspect evidence themselves, not a feed of
claims. Dense, quiet, archival. Think reading room, not dashboard.

**Non-goals:** social features, feeds, gamification, sensational presentation, anything that
implies a real named person belongs to or serves a hidden agenda.

---

## 2. Stack and commands

- Vite + React 18, JavaScript (`.jsx`), Tailwind CSS, React Router 6/7, shadcn/ui primitives
  in `src/components/ui/` (mostly unused — the app is hand-built).
- Backend: Base44 platform. Entities are JSON schemas in `base44/entities/`; server functions
  are TypeScript in `base44/functions/<name>/entry.ts`. The client SDK is pre-initialised at
  `@/api/base44Client`.
- Icons: `lucide-react` only.
- No other UI libraries. `date-fns`, `recharts`, `framer-motion`, `react-markdown` are installed.

```
npm run dev        # vite dev server
npm run build      # vite build — must exit 0 before you call anything done
npm run lint       # eslint
```

`@/` is an alias for `src/`. Never use relative paths across directories.

---

## 3. Routes

Defined in `src/App.jsx` (edit surgically — never rewrite the router or the auth wrappers):

| Path | Page | Auth |
| --- | --- | --- |
| `/` | `src/pages/Home.jsx` — search console + saved readings | protected |
| `/reading/:id` | `src/pages/ReadingDetail.jsx` — the map, filters, detail panel | protected |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/mfa` | platform auth pages | public |
| `*` | `PageNotFound` | public |

Auth is the Base44 platform's own (`src/lib/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`,
`src/pages/Login.jsx` etc.). **Do not reimplement, restyle away, or bypass any auth flow.**
The five auth routes and their MFA steps must stay registered exactly as they are.

---

## 4. Data model

### Entity: `Reading` (`base44/entities/Reading.jsonc`)

Top level:

| Field | Type | Meaning |
| --- | --- | --- |
| `query` | string | The pattern the user asked to decode |
| `domain` | string | Evidence field: `any, actors, film, music, news, politics, books, social` |
| `thesis` | string | One sentence naming the shape of the pattern |
| `summary` | string | 90–140 word analytical summary |
| `confidence` | enum | `speculative, moderate, strong` |
| `verdict` | object | `{ level, statement, what_would_change_it }` |
| `nodes` | array | See below |
| `edges` | array | See below |
| `sources` | array | `{ title, url }` — the traced sources |
| `node_count` | number | Denormalised node count for cards |

Node:

| Field | Meaning |
| --- | --- |
| `id` | short lowercase slug, unique within the reading |
| `label` | display name |
| `type` | `person, work, branding, symbol, institution, concept, event` |
| `media` | `image, video, audio, text, other` — the medium the evidence is met in |
| `image_url` | direct image URL (re-hosted public file or a verified original) |
| `image_origin` | `artifact` (image shows the artefact) or `source` (the source page's own picture) |
| `artifact` | what the object literally is, with date range (branding/symbol) |
| `visual_features` | observable geometry, colour, arrangement, typography |
| `lineage` | documented origin of the mark: issuing body, date, what changed |
| `evidence` | what is observed |
| `source` / `source_url` | where it is documented |
| `significance` | why it matters to the pattern |

Edge:

| Field | Meaning |
| --- | --- |
| `source`, `target` | node ids |
| `relation` | direction of descent or the nature of the link ("adopted from", "reversed version of", "appears in") |
| `trail` | `genealogy` \| `resemblance` \| `context` — **the two-trail distinction** |
| `confidence` | 0–1, calibrated from observable overlap only |
| `note` | free text |
| `shared_features` / `differing_features` | required on `resemblance` edges |
| `citation` / `citation_url` | author, title, year + link — required on `genealogy` edges |

Older readings may lack `trail`, `citation` or `lineage`. The frontend infers a trail:
shared/differing features → `resemblance`; a citation → `genealogy`; otherwise `context`
(see `src/lib/trails.js`). Keep that fallback: old records must keep rendering.

---

## 5. Backend: `decodePattern`

`base44/functions/decodePattern/entry.ts`, invoked from the client as
`base44.functions.invoke("decodePattern", { query, domain })`.

- Authenticated only (`401` otherwise). `query` is trimmed to 200 chars, minimum 3.
- Calls `InvokeLLM` with `add_context_from_internet: true` and a strict
  `response_json_schema`; the prompt is the product's editorial contract.
- Sanitises everything: node ids slugged and deduplicated, unknown enum values coerced,
  edge endpoints resolved to real node ids, confidence clamped 0–1, text lengths capped,
  ≤26 nodes / ≤60 edges / ≤12 sources.
- Attaches media: verifies each model-supplied `image_url` (must be a real image file,
  ≤4 MB), re-hosts it to public storage, then falls back to the source page's `og:image`.
  Unverifiable page links are dropped; refusals (e.g. 400 from a proxy) are kept because they
  may render in a browser.
- Returns `{ analysis }`, or `{ error }` with `400 / 401 / 502 / 500`.
  `502` means no coherent map could be built.

**The prompt is the product.** Its rules — real, checkable nodes only; no invented URLs;
observable feature descriptions; shared *and* differing features on every comparison; at least
four cited genealogy edges; calibrated confidence; an honest verdict including
`no_resemblance`; no allegations about real people — are what make the output trustworthy.
A redesign may re-skin the UI freely. It may **not** weaken these rules, drop the trail
distinction, or present resemblance as association.

Client flow (`src/pages/Home.jsx`): submit → invoke → `Reading.create({...analysis, query, domain, node_count})`
→ `navigate('/reading/<id>')`. Errors surface inline above the console.

---

## 6. Frontend file map

```
src/pages/Home.jsx                     hero, SearchConsole, saved readings grid, footer disclaimer
src/pages/ReadingDetail.jsx            loads a reading; media + trail filters; map; gallery; panel/summary
src/components/SiteHeader.jsx          sticky header, brand sigil, optional right slot
src/components/home/SearchConsole.jsx  query input, domain chips, presets, busy state
src/components/home/ReadingCard.jsx    one saved reading in the library grid
src/components/map/ConnectionMap.jsx   SVG force-map: pan, zoom, node drag, hover focus, reset
src/components/map/MapNode.jsx         one node: circle sized by degree, colour by type, label
src/components/map/MapEdge.jsx         one edge: colour + dash by trail, weight by confidence
src/components/map/NodePanel.jsx       selected node: features, lineage, evidence, links + citations
src/components/map/NodeMedia.jsx       node image + caption + "open video/audio/source"
src/components/map/MediaFilter.jsx     all findings / image / video / audio / text / other + counts
src/components/map/TrailFilter.jsx     all trails / lineage / resemblance / context + counts
src/components/map/MapLegend.jsx       node-type legend with counts
src/components/reading/ReadingSummary.jsx  verdict, thesis, summary, legends, lineage list, sources
src/components/reading/VerdictCard.jsx     the stated conclusion
src/components/reading/MediaGallery.jsx    thumbnails of every image-bearing node in view
src/components/media/NodeImage.jsx         image wrapper that hides itself on failure
src/hooks/useMapLayout.js              memoised force simulation → positions in a 1000×680 box
src/lib/nodeTypes.js                   type labels, colour tokens, edge weight
src/lib/mediaTypes.js                  media labels, inference, counts
src/lib/trails.js                      trail metadata, inference, colours, counts, cited lineage
src/lib/verdict.js                     verdict labels, blurbs, text classes
src/lib/domains.js                     domain chips, labels, preset queries
```

---

## 7. Design system as it exists

Tokens live in `src/index.css` (`:root` and `.dark`, identical — the app is dark-only) and are
mapped in `tailwind.config.js`. Use mapped classes (`bg-card`, `text-muted-foreground`,
`font-heading`); never hardcode hex or `bg-white`.

Core tokens (HSL channels):

```
--background 240 6% 4%      --foreground 40 14% 93%
--card 240 5% 7%            --popover 240 6% 6%
--primary 40 52% 60%        --primary-foreground 240 10% 6%
--secondary 240 4% 12%      --muted 240 4% 11%
--muted-foreground 40 7% 60%
--accent 240 4% 15%         --border 240 5% 16%
--input 240 5% 19%          --ring 40 52% 58%      --radius 0.35rem
```

Node types: `--node-person 352 52% 66%`, `--node-work 176 34% 54%`,
`--node-branding 96 30% 55%`, `--node-symbol 40 56% 62%`,
`--node-institution 212 46% 64%`, `--node-concept 268 36% 70%`, `--node-event 22 60% 64%`.

Trails: `--trail-genealogy 40 56% 62%` (solid), `--trail-resemblance 212 48% 64%` (dashed),
`--trail-context 40 6% 58%` (dotted).

Fonts (`--font-heading` / `--font-body` / `--font-display` / `--font-mono`):
Cormorant Garamond (serif display), Inter (body), JetBrains Mono (labels). Loaded via a Google
Fonts `@import` at the very top of `src/index.css`.

Utilities defined in `src/index.css`:

- `.label-xs` — mono, 10px, 0.24em tracking, uppercase. The app's signature micro-label.
- `.map-field` — dotted radial background behind the map.
- `.veil` — soft radial glow at the top of the page.

Conventions: `font-heading` for titles, `label-xs` for metadata and controls, thin
`border-border/60`-ish hairlines instead of shadows, rounded-md at most, generous whitespace,
no gradients except the `veil` wash.

---

## 8. Current UX

**Home.** Header → eyebrow → large serif headline → explanatory paragraph → search console
(input + Decode button, field chips, preset queries, 15–40 s progress line) → "Your readings"
grid (loading skeletons, empty state) → footer disclaimer.

**Reading detail.** Title + domain + node/link counts + relative date → two filter rows
(medium, trail) → interactive map → media gallery → right rail: selected node panel, otherwise
the summary (verdict, thesis, summary, node legend, two-trail legend, hubs, documented lineage
with citations, traced sources, disclaimer). On mobile the rail stacks below and scrolls into
view when a node is selected.

**Map.** Drag to pan, scroll/pinch to zoom, drag a node to pin it, hover/select to focus its
neighbourhood, reset control. SVG viewBox 1000×680, min-width 660 px with horizontal scroll on
small screens.

---

## 9. Known rough edges a redesign should address

1. **First impression.** The hero is text-heavy; the app's actual product — the map — is never
   visible until a reading is open. A live or sample map on the landing screen would sell it.
2. **The map is the star but reads as a diagram.** Nodes are uniform circles with truncated
   labels; nothing shows that a node has an image. Consider image-bearing nodes, clustering by
   type, or a lineage lane that lays genealogy out as a chronological chain rather than a blob.
3. **Two trails are only distinguished by stroke style.** A reader cannot tell at a glance
   which half of the map is cited history and which is visual comparison.
4. **Reading detail is dense and desktop-first.** The right rail and two filter rows compete for
   attention on laptop widths; the mobile order (map → gallery → panel) buries the conclusion.
5. **No reading-level wayfinding.** Long readings have no index, no "jump to verdict", no way
   to compare two readings.
6. **`index.html` title is still `Base44 APP`** and there are no meta/OG tags.
7. **Auth pages are platform defaults** and visually unconnected to the research aesthetic
   (restyle in place only — never change their flow).

---

## 10. What a redesign must preserve (do-not-break list)

- The `decodePattern` request/response contract and every editorial rule in its prompt.
- The trail distinction (`genealogy` / `resemblance` / `context`) and its inference fallback
  for older records; citations stay visible and clickable.
- `shared_features` and `differing_features` stay visible on comparison edges, in the panel.
- The verdict, confidence and the closing disclaimer stay in the reading.
- Node media rendering (image, open video/audio, source link) and the media filter.
- Auth: all five routes, `ProtectedRoute`, MFA screens and flows, `src/lib/AuthContext.jsx`,
  `src/lib/authMfa*.js` — untouched.
- Entity schema field names (data already stored must keep rendering).
- `npm run build` exits 0; no new npm packages; `lucide-react` icons only; `@/` imports.

---

## 11. Redesign tasks (suggested scope)

1. Rework `Home` into a landing screen that shows the product: headline + console beside a
   sample map preview, readings as a quiet archive below.
2. Give the map a distinct visual language: lineage rendered as a readable chain with dates,
   resemblance as a comparison field, context as faint connective tissue; nodes that carry
   images should say so.
3. Restructure `ReadingDetail` so the verdict and thesis lead, the map is the centre, and the
   evidence rail is secondary; define a deliberate mobile order.
4. Redesign the node panel as an evidence sheet: artefact image, features, lineage with citation,
   each link labelled by trail, sources at the end.
5. Refine the type and spacing system (headline scale, label rhythm, section spacing) while
   keeping the serif/mono pairing and the dark archival palette — or propose a deliberate,
   justified alternative palette in `src/index.css` + `tailwind.config.js`.
6. Add real document metadata (title, description, OG tags) in `index.html`.

**Acceptance:** every flow in section 8 still works end to end; old readings still render;
build passes; no editorial guarantee is weakened.

---

## 12. Verification checklist

- `npm run build` → exit 0.
- Decode a pattern from `/` → lands on `/reading/:id` with nodes, edges, images and a verdict.
- Filter by medium and by trail; counts match what is drawn.
- Open a node with an image, a genealogy edge with a citation, and a resemblance edge with
  shared and differing features — all visible and clickable.
- Open a reading saved before trails existed (no `trail` field) — it still renders.
- Sign out → login → back in; MFA screens untouched.
- Narrow to 390 px: no horizontal page scroll except the map's own scroll container.
