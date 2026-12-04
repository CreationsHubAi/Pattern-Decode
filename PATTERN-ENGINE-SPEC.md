# Pattern Engine — Product Spec (v2)

From the owner interview on 2026-12-04. This **replaces PatternDecoder** as the product
direction. `VISION.md` and `REDESIGN-BRIEF.md` still describe the existing code. Where they
conflict with this file, this file wins, except for the rules repeated in §7.

---

## 1. What it is

A **private research search engine** for occult-style patterns across history and the present.

You ask a question in plain language, for example:
- "Does the number 47 connect Colombia's earthquake to anything?"
- "Map Jensen Huang's career dates."
- "What happened on eclipse days in 2026?"

The engine gathers **verified** dates, names and events, runs every pattern test against them,
and returns a **report with black-and-white verdicts**.

The model is the kind of pattern-reading popular on social media: date spans, name ciphers,
calendar coincidences, "pop culture predicted it", and occult symbols. The app makes those
methods **systematic and checkable**. Each claimed pattern either passes or fails, and the
report shows why.

**Audience:** the owner only. Reports are **private by default**.

---

## 2. Input: one search box

A single free-text query. The engine works out what the query is about:

| Query is about… | Engine builds… |
| --- | --- |
| a person or company | a timeline: birth, death, hires, departures, rehires, founding, IPO, deals, awards |
| an event | its date, place and casualty or money figures, plus same-date and same-number events in history |
| a number or date | where that number or date recurs as a span, cipher value, count or date across the corpus |
| an image | symbol comparison against the reference library (§5.5) |

**Numbers are search-specific.** The user names the number(s) to test, for example "find 33s
and 47s". There is no fixed global list. If no number is named, the engine reports which
numbers came out exactly, but only numbers the user asked for count toward a verdict.

---

## 3. Evidence sources (every fact must be sourced)

1. **Wikidata / Wikipedia:** structured dates (birth, death, start and end of positions, founding).
   This is the main source for timelines.
2. **News: cross-referenced across all sources.** The engine does not trust one outlet. It
   searches the news broadly and counts how many independent outlets report the same date or
   number:
   - **GDELT** (free; monitors worldwide news in 100+ languages, back to 2015, with event
     records back to 1979) for breadth and cross-referencing;
   - **web and news search plus article scraping** (Firecrawl) to read the actual articles
     and pull exact dates and figures;
   - older history comes from Wikipedia and Wikidata and from digitised newspaper archives
     where available.
   A news fact counts as verified when **at least 2 independent outlets** agree on it. Where
   outlets disagree (e.g. a death toll of 47 vs 49), the fact is marked *conflicting* and is
   not used for matching.
3. **Astronomy and calendars, computed locally:** eclipses, moon phases, solstices and
   equinoxes, Friday the 13ths, plus religious and esoteric feast days (with sourced calendar
   definitions).
4. **Pop-culture archives:** film, TV and episode air dates, magazine covers, album releases.

History range: **anything documented**, from ancient times to today, wherever a reliable date exists.

### Fact verification rule
- Every date and number used in a pattern must carry **at least one citation**, with its URL
  and retrieval date.
- Unsourced or conflicting facts are **flagged and excluded** from pattern matching, and
  listed separately under "Unverified".
- Example: "Jensen Huang was fired after 33 years at Nvidia and rehired 3 weeks later." If
  there's no source for a firing, the claim is marked *Unverified* and no pattern is
  computed from it.

---

## 4. Verdicts: black and white

Every candidate pattern gets **three yes/no checks**. It is shown as **PATTERN CONFIRMED** only
if all three pass. Otherwise it is **NOT CONFIRMED**, with the failed check named.

| Check | Passes when |
| --- | --- |
| **1. Facts** | Every date or name in the pattern is sourced (§3). |
| **2. Math** | The arithmetic is **exact**. A span means to the day: 33 years and 4 days is *not* 33 years. Cipher values are computed, not quoted. No near-misses are counted. |
| **3. Chance** | The match is unlikely to come up by luck, given how many comparisons the engine tried. |

### How the chance check works
The engine counts everything it tried for a search: dates × span units (days, weeks,
months, years) × ciphers × target numbers. It then estimates the probability of getting
**at least one** hit of this kind from random dates and names of the same size. The pattern
passes only if that probability is below **1 in 20 (5%)**. In plain terms: if you could
re-run the same search on random, made-up dates and names, a confirmed pattern is one that
would turn up by luck in fewer than 1 of every 20 runs. The threshold is fixed in the code.
Corrections for multiple comparisons are built in.

The report shows the math in plain words, for example: *"Tried 6 ciphers × 4 span units × 2
numbers on 14 dates. A random set this size produces at least one 47 about 61% of the time,
so this hit is NOT CONFIRMED."*

This check is what makes a confirmed result meaningful. Without it, enough ciphers and spans
will turn up any number for any event.

---

## 5. Pattern tests

### 5.1 Date math
- Spans between any two dated events in years, months, weeks and days, exact only.
- Anniversaries, same day-of-year across events, and age at event.
- Day-of-year and days-remaining-in-year.
- Date numerology (e.g. 8/16, 8+16, digit sums), with **each method listed** so the
  chance check counts it.

### 5.2 Gematria and name ciphers
- Standard ciphers: English Ordinal, Full Reduction, Reverse Ordinal, Reverse Reduction,
  Sumerian (×6), Hebrew and Greek isopsephy (on transliterations), Jewish/Latin.
- Letter-position initials (e.g. H=8, P=16).
- **Every search runs the full standard cipher set by default.** You can untick ciphers
  per search.
- Every cipher used is listed in the evidence table and counted by the chance check.

### 5.3 Astro and calendar
- Eclipses (solar and lunar), full and new moons, solstices and equinoxes, Friday the 13th.
- Religious and esoteric calendar days, each with a sourced definition.
- Distance in days from an event to the nearest astro or calendar marker.

### 5.4 Pop-culture "predictions"
- Finds earlier works (episodes, films, covers, albums) whose title, plot keywords or
  release date match a later event.
- The report states the gap in time and what matches **and what does not**.
- The chance check counts the size of the searched catalogue.

### 5.5 Occult symbolism
- **Symbols in images:** upload or link an image (logo, cover, video frame). It is compared
  with the reference library, listing shared **and** differing features. This reuses
  PatternDecoder's image comparison.
- **Symbolic dates and names:** feast days, deity and demon names, Masonic and esoteric terms
  in titles, names and places.
- **Reference library:** a browsable glossary of documented symbols, each with its
  documented origin, first known use, and sources.

---

## 6. The report

Four views of the same evidence:

1. **Timeline:** verified events on a dated axis, with number links drawn between them and
   coloured by verdict.
2. **Connection map:** the existing node-and-edge map (people, events, works, symbols).
3. **Written briefing:** an article-style write-up with inline citations. Confirmed patterns
   come first, and not-confirmed ones are summarised with the reason.
4. **Evidence table:** one row per pattern: facts and sources, the math, the cipher or method,
   the comparison count, the chance probability, and the three-check verdict.

Exports: PDF (print stylesheet) and Markdown, as before.

---

## 7. Rules that carry over

- **Patterns, not accusations.** Reports may show verified dates and the number links between
  them for real people. They **never state or imply** that a person belongs to a cult or secret
  society, was sacrificed, took part in a ritual, or was harmed or killed on purpose. A
  confirmed pattern is a statement about **numbers and dates**, nothing more.
- Resemblance is not association: image matches list shared and differing features.
- Every claim is traceable to a source.
- The disclaimer travels with every report and export.

---

## 8. What happens to PatternDecoder

Keep what fits:
- **Keep:** Base44 setup, login and MFA, the connection map components, PDF and Markdown
  export, and the image upload and comparison pipeline.
- **Change:** public share links become **off by default**. Reports are private, and sharing
  is an opt-in per report.
- **Archive:** existing symbol readings stay viewable but read-only.
- **Replace:** the home search console becomes the new single search box. `decodePattern` is
  replaced by the new engine functions (§9).

---

## 9. Proposed build outline (for review, not yet started)

Backend (Base44 functions):
- `searchQuery`: classify the query, then gather facts from the sources in §3.
- `verifyFacts`: normalise dates, attach citations, and flag unverified or conflicting facts.
- `runPatternTests`: run the deterministic date math, ciphers and calendar tests (§5.1–5.3).
  This is plain code, not an LLM, so results are reproducible.
- `scorePatterns`: count comparisons, run the chance check, and assign verdicts (§4).
- `findPredictions` and `compareSymbols`: the pop-culture and image tests (§5.4–5.5).
- `writeBriefing`: an LLM writes the briefing **only from** the verified evidence table.

Entities: `Report`, `Fact` (date, value, sources, status), `Pattern` (method, math,
comparisons, p-value, verdict), `Symbol` (reference library).

Phasing:
1. Date math, ciphers, calendar, fact verification, evidence table and verdicts.
2. Timeline and briefing views, plus Wikidata and news ingestion.
3. Astro tables, the pop-culture catalogue, the symbol library and image comparison.

---

## 10. Build status

**Phase 1 (built 2026-12-04):**
- Engine (`src/lib/engine/`): exact date spans, age at event, 7 date-number methods, 7 English
  ciphers plus initials, reported figures, 15 fixed calendar markers (including Friday the 13th),
  and the seeded Monte Carlo chance check (2,000 runs) with multiple-comparison correction.
  It is plain code, so the same facts always give the same report. Tests: `npm test`.
- `gatherFacts` function: collects sourced facts, opens every source, checks that the page
  mentions the fact, and marks each fact verified, unverified or conflicting.
- `Report` entity. Pages: new search on `/`, report page `/report/:id` with the evidence table
  (three checks per match), facts and sources, numbers found, method notes, and a re-run with
  different numbers or ciphers on the same facts.
- Old symbol readings stay in a read-only archive section.

Design note found while testing: a reported figure equal to the number searched (47 deaths,
searching 47) is usually why it was searched, so one such match is treated as free and never
counts as evidence on its own.

Not yet built: timeline, connection-map and briefing views, Wikidata and GDELT ingestion
(phase 2); astronomy, pop-culture predictions and symbols (phase 3).

## 11. Decisions log
- 2026-12-04: chance threshold is 1 in 20 (5%), fixed. Ciphers: the full set runs by default
  and can be unticked per search. News is cross-referenced across all sources (GDELT plus
  search and scraping), and a fact needs 2 or more independent outlets.
