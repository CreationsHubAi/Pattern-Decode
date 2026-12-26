---
version: 1
slug: "src-components-case-caseview-jsx"
primary_target: "src/components/case/CaseView.jsx"
related_targets: ["src/pages/Home.jsx"]
---

# Case screen

Scope: the whole app shell and the case screen (`src/components/case`, `src/pages`).
Mode: Operate. Audience: the owner, on phone and computer equally; readers of a shared link.
Job: check a claim against the quotes that back or dispute it, then share that as proof.
Constraints: three fixed grades; graphic footage covered until chosen; light theme.

## Direction contract

- **THESIS:** A case is a binder of exhibits. Every claim is answered by the quotes themselves, labelled like court exhibits. Refuses the dark conspiracy-board look and the stat-tile dashboard.
- **OWN-WORLD:** White paper panels on a cool grey desk, a navy bar, black ink. One loud colour: exhibit-sticker yellow, used for the sticker, the selected row and the main action. Blue sticker for evidence against. Archivo for the interface, Source Serif 4 only for quoted words. Grade colours green, ochre, violet as tinted labels.
- **STORY:** The reader sees the finding, picks a claim, reads the quotes that prove or dispute it with their sources, and trusts the grade because the wording is confirmed. Then shares.
- **FIRST VIEWPORT:** Navy bar with the section tabs and a yellow New button. White band: case title, finding, Share proof and report buttons. Below, two panes: claims table left (number, claim, grade, exhibits), selected claim right with its exhibits. On a phone the panes stack.
- **FORM:** Exhibit binder, picked by the owner from three sketches; seed:625fc48c394c7bf2.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
