# PatternDecoder — Owner's Vision

Answers from the vision interview, 2026-11-27. Read with `REDESIGN-BRIEF.md`. Where the two
differ, this file is the newer intent, but it never overrides the brief's do-not-break list
(§10) or the editorial rules in `decodePattern` (§5).

---

## 1. Purpose and audience

**PatternDecoder is a tool for creators and journalists.** People run a reading to get
material they can cite, link to and build a video, article or thread on. The output has to
hold up in public: every claim traceable, every comparison stating what is shared *and* what
differs, and the verdict honest, including `no_resemblance`.

What follows from that:
- The reading is a **publishable artefact**, not just a private workspace view.
- Citations, sources and the disclaimer must survive every way a reading leaves the app
  (link, report).
- The "reading room, not dashboard" tone stays: credibility is the product.

## 2. Motif families (all four are first-class)

| Family | Typical query | Leans on |
| --- | --- | --- |
| Branding lineage | a logo, wordmark or mascot traced to heraldry or older marks | genealogy trail, trademark records |
| Esoteric / occult symbols | eye, pyramid, owl, hexagram in music videos, film, album art | resemblance trail, symbol references |
| Political iconography | party marks, propaganda styles, flags, campaign branding | genealogy and resemblance |
| Narrative archetypes | recurring story shapes and character types across film, books, news | context trail, works and concepts |

Domain chips and preset queries (`src/lib/domains.js`) should include examples from all four.

## 3. Evidence sources

1. **Open web via the LLM.** Keep `InvokeLLM` + `add_context_from_internet`, with the current
   strict citation rules.
2. **Archives and registries.** Prefer dated, checkable records: Wikimedia Commons, Wikidata,
   USPTO / WIPO trademark records, museum and library collections. These should anchor genealogy
   edges (issuing body + date) wherever they exist.
3. **User-uploaded images.** Two entry points (see §6).

## 4. Real people: strict, as in the brief

People appear only as **documented users of a mark**. No claims or hints about belief,
membership, intent or conduct. The closing disclaimer goes with the reading everywhere,
including the public share page and every exported report. This matters even more because
esoteric and political motifs are in scope and readings are public (§5).

## 5. Sharing and export

- **Shareable public link: public by default.** Every reading gets a read-only public URL
  (new unauthenticated route, e.g. `/r/:shareId`) that opens without logging in.
  - **Safeguards (confirmed by owner, 2026-11-28)**, none of which change the default:
    - an owner **Unpublish / make private** control on every reading;
    - `noindex` on share pages, so readings don't appear in search engines unless chosen;
    - a non-guessable `shareId`, not the record `id`;
    - verdict, confidence and disclaimer shown above the fold on the share page.
  - Why these matter: the `decodePattern` prompt names child-abuse iconography catalogued
    by law enforcement (e.g. the FBI "boylover" symbols) as example documented symbols, so
    public readings can put a named brand next to that iconography. The verdict and
    disclaimer must always travel with the link.
  - The share page needs no auth wrapper. The existing auth routes stay untouched.
- **Full report (PDF / Markdown).** The whole reading as a document: verdict, thesis, summary,
  per-node evidence sheets, lineage with citations, resemblance comparisons (shared and
  differing), sources, disclaimer. PDF via the browser's print stylesheet (`window.print()`
  with a print CSS), so no new npm packages. Markdown generated client-side as a download.
- Not needed now: image/PNG card exports, a standalone citation list (the report covers it).

## 6. Image uploads: both entry points

1. **Upload starts a reading.** On `/`, the console accepts an image (logo, screenshot,
   thumbnail) with an optional text query. The backend describes the image's observable
   features and decodes from there.
2. **Upload as comparison.** Inside an existing reading, the user drops in an image. The app
   compares it with the reading's documented symbols and adds a `resemblance` edge (or edges)
   with `shared_features` and `differing_features`, under the same rules as model-generated
   comparisons.

Both need backend work (upload to storage, a vision-capable LLM call, new or extended
functions). The editorial rules apply unchanged. An uploaded image is a `branding` (or `work`)
node with `image_origin: "artifact"`.

## 7. Look and feel

**Keep the dark reading room** (current palette, Cormorant Garamond + Inter + JetBrains
Mono, `label-xs` rhythm, hairlines, no shadows) and refine it. No theme toggle. The print/PDF
stylesheet is the one place a light, paper-like rendering is expected.

## 8. Map: switchable views

One reading, three views, switched with a segmented control. Filters (medium, trail) carry
across all three:

| View | Shows | Layout |
| --- | --- | --- |
| **Timeline** | genealogy trail | dated left-to-right chain of marks/events, citations on each link |
| **Comparison** | resemblance trail | side-by-side plates: artefact image ↔ documented symbol, shared vs differing features listed |
| **Network** | everything | current force map, improved: image-bearing nodes as thumbnails, trails colour-coded and visibly distinct, context faint |

Each view should be clean enough to screenshot as-is.

## 9. Landing: the signed-in workspace

`/` stays protected. It's the workspace, not a marketing page: console (text + image upload)
beside a sample or most-recent map preview, with the readings archive below. Public visitors
only ever see share pages (`/r/:shareId`) and the auth screens.

## 10. Devices: desktop and mobile equally

Mobile needs a deliberate order on the reading page:
**verdict → thesis → view switcher + map → evidence (selected node / summary) → sources →
disclaimer.** The same order applies to the public share page. 390 px with no page-level
horizontal scroll.

## 11. Phasing

| Phase | Scope |
| --- | --- |
| **1. Landing + share/export** (first) | New workspace home with map preview; public share route + publish controls; PDF/Markdown report; `index.html` title/meta/OG |
| 2. Reading page + map views | Verdict-led reading layout, Timeline / Comparison / Network, evidence-sheet node panel, mobile order |
| 3. Uploads | Upload-to-start and upload-as-comparison, backend vision pipeline |
| 4. Polish | Type/spacing refinement, auth page restyle (in place, flows untouched) |

Note: the phase 1 share page renders a reading, so it should be built from the components that
phase 2 will refine, or at least not duplicate them.

## 12. Decisions and findings

- **Safeguards in §5: confirmed.**
- **Landing preview: the user's most recent reading.** With no readings yet, show the empty
  state (no fixed sample).
- **Source:** pulled from the Base44 app *PatternDecoder* (`6ae7f72be4360e93fc935ae8`, main)
  into this repo on 2026-11-28. Every mirrored file is byte-identical to Base44 (checked by
  sha256). `npm run build` and `npm run lint` pass.
  - Not mirrored: Base44's `package-lock.json`; the committed one was regenerated by `npm install` here, so pinned versions may differ slightly from Base44's;
    `public/redesign-brief.md` (same brief as `REDESIGN-BRIEF.md`), `src/pages/OAuthConsent.jsx`
    (not routed or imported), and the unused shadcn primitives in `src/components/ui/`. Only
    the ones the app imports were copied: button, command, dialog, image (+ helpers),
    input, input-otp, label, popover, toast, toaster, use-toast.
- **Finding: `/mfa` is not routed.** The brief (§3) lists `/mfa` as a registered auth route,
  but `src/App.jsx` registers only `/login`, `/register`, `/forgot-password` and
  `/reset-password`. `src/pages/Mfa.jsx` exists but is never mounted, and `authMfaFlow.js`
  redirects to `/mfa`. Ask the owner before adding the route: it's an auth change.
