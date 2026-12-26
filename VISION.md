# Truth

Truth is a research tool for people who look into theories: to write reports, to make videos, or
just to find out. You name a theory; it finds the documents, photographs and footage on both
sides, maps how they connect, and shows where each claim stands today. The hours go into
thinking, not into searching.

## How it flows

1. **Ask.** Type a theory, an event or a question.
2. **Watch it build.** Sources for the theory, sources against it, archive records, footage and
   photographs are gathered side by side, then every quotation is checked against its page.
3. **Explore the map.** An evidence tree (theory → claims → sources), a web of the people,
   organizations, documents and places involved, a 360° sunburst, a timeline and a world map.
   Hover to trace, click to open.
4. **Add what you find.** A link, a scan of a letter, a photograph, a connection. It is checked
   automatically and the whole topic updates.
5. **Publish.** A public report page with numbered sources, or a video pack: script outline,
   shot list and a credited media list.

## Principles

- **A standing, never a verdict.** Each claim is Established, Conflicted, Rejected or a Lead.
  There is no overall ruling on a theory, and a standing moves whenever a source is added. A
  lead is an invitation to dig, not a dismissal.
- **Standings are set by rule, not by a model's confidence.** Established needs two independent
  sources with the wording confirmed on the page. The rules live in `base44/shared/topic.ts` and
  are covered by `tests/topic.test.mjs`.
- **One shared page per topic.** Anyone can read a topic. Anyone signed in can add to it. Nobody
  approves additions by hand; validity is checked automatically (the page must open, quoted
  words must be on it, opinion and social posts stay leads, uploaded files are marked as
  contributed and cannot establish a claim alone).
- **Patterns are a separate layer.** Gematria, date numerology and symbolism are there to explore
  and never change where a claim stands.
- **Every piece of media keeps its origin.** Credit, licence and source travel with each photo,
  clip and quotation into reports and video packs.
- **Allegations are reported as allegations**, with who makes them. No private information about
  living people who are not public figures.

## Shape of the code

- `base44/entities/` — `Topic` (shared, world-readable, written only by functions) and `Report`.
- `base44/functions/` — `investigate` (start → gather → check → weigh), `contribute`, `videoPack`.
- `src/pages/` — `Home`, `Investigate`, `Topic`, `ReportEdit`, `ReportView`.
- `src/components/map/` — the pan-and-zoom canvas and the three map views.
- `src/components/topic/` — one file per section of a topic.
- `src/lib/sampleTopic.js` — the worked example at `/t/example`, which needs no account.

The app is free to use.
