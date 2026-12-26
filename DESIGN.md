---
name: PatternDecoder
description: A case is a binder of exhibits. Claims are answered by the quotes themselves, labelled like court exhibits.
colors:
  navy-bar: "hsl(221 51% 16%)"
  ink: "hsl(221 39% 11%)"
  ink-muted: "hsl(220 18% 35%)"
  desk-grey: "hsl(218 22% 93%)"
  paper: "hsl(0 0% 100%)"
  paper-shade: "hsl(220 23% 97%)"
  paper-hover: "hsl(220 20% 94%)"
  rule: "hsl(219 21% 85%)"
  rule-strong: "hsl(219 21% 72%)"
  sticker-yellow: "hsl(46 100% 62%)"
  against-blue: "hsl(221 69% 46%)"
  error-red: "hsl(0 68% 40%)"
  grade-verified: "hsl(150 61% 28%)"
  grade-verified-tint: "hsl(145 42% 91%)"
  grade-debated: "hsl(39 100% 27%)"
  grade-debated-tint: "hsl(41 86% 89%)"
  grade-speculation: "hsl(266 46% 44%)"
  grade-speculation-tint: "hsl(266 57% 93%)"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.55
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.3
  quote:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  sm: "2px"
  md: "4px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  button-hover:
    backgroundColor: "{colors.paper-shade}"
  button-primary:
    backgroundColor: "{colors.navy-bar}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  button-sticker:
    backgroundColor: "{colors.sticker-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  button-quiet-hover:
    textColor: "{colors.ink}"
  panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "24px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
  exhibit:
    backgroundColor: "{colors.paper-shade}"
    textColor: "{colors.ink}"
    typography: "{typography.quote}"
    rounded: "{rounded.md}"
    padding: "24px 20px 16px"
  sticker:
    backgroundColor: "{colors.sticker-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "2px 12px"
  sticker-against:
    backgroundColor: "{colors.against-blue}"
    textColor: "{colors.paper}"
  grade-badge-verified:
    backgroundColor: "{colors.grade-verified-tint}"
    textColor: "{colors.grade-verified}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  grade-badge-debated:
    backgroundColor: "{colors.grade-debated-tint}"
    textColor: "{colors.grade-debated}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  grade-badge-speculation:
    backgroundColor: "{colors.grade-speculation-tint}"
    textColor: "{colors.grade-speculation}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  section-tab:
    backgroundColor: "{colors.navy-bar}"
    textColor: "{colors.paper}"
    padding: "10px 12px"
  filter-tab-active:
    backgroundColor: "{colors.navy-bar}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
---

# Design System: PatternDecoder

## Overview

**Creative North Star: "The Exhibit Binder"**

A case is a binder of exhibits laid open on a desk. White paper panels sit on a cool grey desk under a navy bar, everything is written in black ink, and each quoted source carries a sticker on its top edge the way a court exhibit does. The reader sees the finding, picks a claim from a table, and reads the quotes that back or dispute it with their sources. The interface is a working tool: tables, tabs, bordered panels, plain labels.

Colour is rationed so that it always means something. Yellow marks an exhibit, the current selection and the main action. Blue marks evidence against, and links. Green, ochre and violet belong to the three grades and appear as tinted labels. Nothing else is coloured. The serif face is reserved for words someone else wrote: quotations are set in Source Serif 4, and the interface speaks in Archivo.

The system rejects the dark conspiracy-board look the app had before, and the dashboard of stat tiles. It is a light theme only; no dark variant is built.

**Key Characteristics:**
- White panels with 1px borders on a cool grey ground; depth comes from tone and borders, not shadow.
- One navy bar, sticky, holding the name, the section tabs of a case and the yellow New button.
- One loud colour, sticker yellow, on exhibits, the selected row and the main action.
- Quotations in serif at 18 to 20px, larger than the interface text around them.
- Grades shown as small tinted labels with fixed names, never softened or hidden.
- Two panes on a computer (claims table, selected claim), stacked on a phone.

## Colors

A cool, ink-on-paper palette: navy, near-black and blue-greys, with one yellow and one blue doing the signalling.

### Primary
- **Navy Bar** (hsl(221 51% 16%)): the top bar, primary buttons, the active filter tab and the active toggle. Also the border of the default button.
- **Ink** (hsl(221 39% 11%)): all body text and headings.

### Secondary
- **Sticker Yellow** (hsl(46 100% 62%)): the exhibit sticker, the New button and the main action of a screen (start a search, publish a case), the underline of the active section tab, the ring and wash on the selected claim row (20% wash, 2px inset ring), the text selection colour, and a 25% wash behind the search-in-progress notice. Always carries Ink text.

### Tertiary
- **Against Blue** (hsl(221 69% 46%)): the sticker on evidence against a claim (white text), links, the focus ring and the focused field border.
- **Grade Verified** (hsl(150 61% 28%) on hsl(145 42% 91%)): the Verified label, and the "wording confirmed" tick under a quote.
- **Grade Up for debate** (hsl(39 100% 27%) on hsl(41 86% 89%)): the Up for debate label.
- **Grade Speculation** (hsl(266 46% 44%) on hsl(266 57% 93%)): the Speculation label.
- **Error Red** (hsl(0 68% 40%)): error text and its 1px border on a white ground. Errors only.

### Neutral
- **Desk Grey** (hsl(218 22% 93%)): the page ground behind every panel.
- **Paper** (hsl(0 0% 100%)): panels, the case band, buttons and fields.
- **Paper Shade** (hsl(220 23% 97%)): panel header strips, the exhibit ground, row hover.
- **Paper Hover** (hsl(220 20% 94%)): hover on quiet controls, the small status tag in the case band.
- **Ink Muted** (hsl(220 18% 35%)): secondary text, column heads, source lines.
- **Rule** (hsl(219 21% 85%)): every 1px border and divider.
- **Rule Strong** (hsl(219 21% 72%)): field borders, unselected toggle borders, dashed empty states.

The connections web adds seven entity colours for its nodes (person hsl(350 60% 42%), work hsl(184 60% 28%), branding hsl(100 40% 32%), symbol hsl(39 100% 27%), institution hsl(221 69% 46%), concept hsl(266 46% 44%), event hsl(20 80% 38%)). They are used inside the web and its legend only.

### Named Rules
**The One Sticker Rule.** Yellow is the only loud colour. It marks an exhibit, the thing currently selected, or the one main action on screen. If a yellow element is none of those three, it is wrong.

**The Blue Means Against Rule.** A blue sticker always means evidence that disputes the claim. Blue elsewhere is a link or a focus state, never decoration.

**The Grade Colours Are Taken Rule.** Green, ochre and violet belong to Verified, Up for debate and Speculation. They are not available for status, charts of other things, or emphasis.

## Typography

**Interface Font:** Archivo (with ui-sans-serif, system-ui, sans-serif), weights 400, 500, 600 and 700. Heading, body and display all resolve to it.
**Quote Font:** Source Serif 4 (with Georgia, serif), weight 400.

Archivo is a plain, slightly wide grotesque that reads like a printed form. Source Serif 4 appears only where the words belong to a source, so a change of typeface always means "this is quoted".

### Hierarchy
- **Display** (700, 32px, 26px on a phone, line-height 1.25, tracking -0.025em): the home page heading only.
- **Headline** (700, 26px, 22px on a phone, line-height 1.25, tracking -0.025em): the case title in the case band.
- **Headline small** (700, 22px, line-height 1.25, tracking -0.025em): the text of the selected claim.
- **Title** (700, 18px): panel headings such as Summary, The case against, Your cases, Sources.
- **Body** (400, 16px, line-height 1.5): findings, reasons, running text. Measure is capped between 70ch and 90ch.
- **Body small** (400, 14.5px): table cells, secondary paragraphs, list-row findings.
- **Meta** (400, 13.5px, Ink Muted): source lines, dates, counts, the disclaimer.
- **Label** (600, 12.5px, line-height 1.3): column heads, fieldset legends, counts in panel headers. Grade labels and stickers use the same size at weight 700.
- **Quote** (Source Serif 4, 400, 20px, 18px on a phone, line-height 1.375): a quoted passage inside an exhibit. In the full source list quotes run at 16px with relaxed leading.

### Named Rules
**The Quoted Words Rule.** Serif is for words taken from a source, wrapped in quotation marks. Interface text, headings and the app's own summaries are never set in serif.

**The Sticker Caps Rule.** Uppercase with wide tracking appears on exhibit stickers and exhibit number tags, where it imitates a printed label. All other labels are sentence case.

## Layout

One centred column, 1440px at most, with 16px side gutters that widen to 24px from 1024px up. Panels are separated by 20px, in both directions.

- **Case screen:** sticky navy bar (56px minimum), then a full-width white band with the case title, finding, a line of meta and the share and report buttons, then the chosen section. Findings is two panes in a 5:6 ratio from 1024px up: the claims table on the left, the selected claim and its exhibits on the right. Below 1024px the panes stack and choosing a claim scrolls to its exhibits.
- **Home:** a main column and a 380px side panel from 1024px up; one column below.
- **Bar on a phone:** the section tabs drop to their own row under the name and scroll sideways.
- **Panel padding:** 16px on a phone, 24px from 640px up (20px in list panels). Panel header strips are 12px tall padding on a Paper Shade ground with a rule below.
- **Rows:** lists are divided by 1px rules, with 16px vertical padding per row; table cells use 12px.
- **Breakpoints in use:** 640px (padding, type steps, hidden table column), 768px (two-up panels), 1024px (two-pane layouts, gutters).
- Numbers in tables and counts are tabular.

## Elevation & Depth

Flat. Layers are told apart by tone (Desk Grey, then Paper, then Paper Shade) and by 1px Rule borders. Panels, buttons, fields, the bar and the map controls carry no drop shadow; the map's default shadows are removed to match.

**Shadow Vocabulary**
- **Sticker lift** (`0 2px 3px hsl(221 39% 11% / 0.18)`): under the exhibit sticker only, so it reads as stuck onto the paper.
- **Selected row ring** (`inset 0 0 0 2px hsl(46 100% 62%)`): the selected claim row, over a 20% yellow wash.

**The Sticker Is The Only Lifted Thing Rule.** The one soft shadow in the system sits under the exhibit sticker. Nothing else is raised off the paper.

## Shapes

Small, squared corners. Buttons, fields, exhibits, toggles and panels use 4px. Stickers, grade labels and small tags use 2px. Full circles are used for two things only: legend dots in the connections web and the round play button on footage.

Borders are 1px in Rule; fields and unselected toggles use Rule Strong. Empty states use a 1px dashed Rule Strong border. The active section tab is marked by a 3px yellow bar on its bottom edge. The exhibit sticker straddles the top border of its exhibit (offset 10px above, 16px from the left). The connections web sits on a dotted field (1px dots, 22px grid, 12% ink).

## Components

### Buttons
Plain bordered rectangles, label in weight 600 at 14px, optional 16px icon to the left.
- **Shape:** 4px corners, 1px border, 8px by 12px padding, 6px gap between icon and label.
- **Default:** Paper ground, Navy Bar border, Ink text. Hover moves the ground to Paper Shade.
- **Primary:** Navy Bar ground, white text. Hover at 90% opacity of the ground. Used for Share proof in the case band.
- **Sticker:** Sticker Yellow ground and border, Ink text. Hover at 85%. Used for New, and for the one main action of a screen: starting a search, publishing a case.
- **Quiet:** Rule border, Ink Muted text at weight 500. Hover darkens border to Navy Bar and text to Ink.
- **States:** colour transitions only. Focus shows the global 2px Against Blue outline, offset 2px. Disabled is 50% opacity with a not-allowed cursor.

### Toggles and filter tabs
- **Field toggles** (search console): 4px corners, 1px Rule Strong border, 6px by 12px padding, 14px text. Active is Navy Bar ground with white text at weight 600.
- **Grade filter tabs** (top of the claims table): the same pill without a border, on a Paper Shade strip; each shows its count in tabular figures at 75% opacity.

### Panels
The paper sheet. Paper ground, 1px Rule border, 4px corners, no shadow. Padding 16px, 24px from 640px up. A panel that holds a list has a header strip (Paper Shade, rule below, Title heading on the left, a Label count on the right) and rows divided by rules.

### Exhibit (signature)
One quoted source, labelled like a court exhibit.
- **Body:** Paper Shade ground, 1px Rule border, 4px corners, padding 24px top, 16 to 20px sides, 16px bottom.
- **Sticker:** absolutely placed on the top edge. Sticker Yellow with Ink text reading "Exhibit N" for evidence that backs the claim; Against Blue with white text reading "Against N" for evidence that disputes it. 12.5px, weight 700, uppercase, wide tracking, 2px corners, the sticker lift shadow.
- **Quote:** Source Serif 4 at 18px, 20px from 640px up, in curly quotation marks.
- **Caption:** 13.5px, Ink Muted. Title and date in Ink at bold, then author, kind and origin joined by middle dots, then the wording check (green with a tick when confirmed, muted with a warning triangle when not), then an underlined Against Blue "Open the source" link.

### Claims table
- **Header row:** Label type in Ink Muted; columns No., Claim, Grade, Exhibits (the last hidden below 640px).
- **Rows:** 14.5px, 12px cell padding, top-aligned, divided by a rule at 70% strength. Hover is Paper Shade. Rows take keyboard focus and respond to Enter and Space.
- **Selected row:** 20% yellow wash with the 2px inset yellow ring.

### Grade labels
Small tinted tags with the fixed grade names. 12.5px, weight 700, 2px corners, 2px by 8px padding, grade colour text on its own tint. The same tag carries counts in case rows ("3 Verified").

### Fields
Full width, Paper ground, 1px Rule Strong border, 4px corners, 12px side padding, 15px text, placeholder in Ink Muted at 80%. Focus changes the border to Against Blue. Single-line inputs are 40px tall.

### Navigation
The navy bar is sticky at the top of every screen: the name at 17px bold on the left, the yellow New button on the right. On a case it carries the section tabs (Findings, Documents, Connections, World map, Footage): 15px text at 75% white, each with a 12.5px count; the active tab is full white at weight 600 with a 3px yellow bar beneath. The bar is hidden in print.

### Case rows
A saved case in a list: bold query, a meta line on the right, a two-line finding in Body small, and three grade labels with counts. The whole row is the link; hover is Paper Shade.

### Print
Saving as PDF shows the report only, in ink on white, with 16mm by 18mm page margins. Report blocks avoid page breaks inside them, and links print as plain text.

## Do's and Don'ts

### Do:
- **Do** put every quoted passage in an Exhibit with its sticker, its source line and its wording check.
- **Do** keep yellow to exhibits, the current selection and the one main action; give it Ink text.
- **Do** use a blue sticker for evidence against a claim, next to the yellow ones, in the same list.
- **Do** show a grade as its tinted label with the fixed name: Verified, Up for debate, Speculation.
- **Do** separate layers with Desk Grey, Paper, Paper Shade and 1px Rule borders.
- **Do** keep corners at 4px for containers and controls, 2px for stickers and tags.
- **Do** cap running text at 70ch to 90ch and use tabular figures for counts.
- **Do** make two-pane layouts stack below 1024px, with the same content and actions on a phone.

### Don't:
- **Don't** bring back the dark conspiracy-board look, or any dark theme.
- **Don't** summarise a case as a row of stat tiles.
- **Don't** set interface text, headings or the app's own summaries in Source Serif 4.
- **Don't** add drop shadows to panels, buttons, menus or the map; the sticker lift is the only one.
- **Don't** use green, ochre or violet for anything other than the three grades.
- **Don't** use uppercase tracked labels outside exhibit stickers and exhibit number tags.
- **Don't** add a second loud colour, gradients or glass effects.
- **Don't** round corners past 4px on containers and controls.
