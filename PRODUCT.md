# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner, using it as a personal research tool. They investigate suspected hidden
history, corruption, secret societies, war and propaganda, then show what they found to other
people. Used equally on a phone and on a computer. People who open a shared case are a secondary
audience: they read, they do not search.

## Product Purpose

The owner names a suspicion. The app finds documents on both sides, quotes them against each
other, grades every claim, and ties the story to people and places. Success is a finished case
the owner can share as proof: quotes, sources and footage that hold up when someone else checks
them.

## Positioning

Grades are set by rule, not by how convincing a claim sounds. Every quote is checked against the
page it came from, and the strongest case against the theory is always shown next to it.

## Operating Context

- Starts from a typed question, optionally with pasted documents of the owner's own.
- A search takes one to three minutes.
- Finished cases are saved privately, published by read-only link, and exported as PDF or Markdown.
- Sources are scanned originals (Internet Archive), official statements, reporting, court records
  and video.

## Capabilities and Constraints

- Three grades, with fixed names: **Verified**, **Up for debate**, **Speculation**.
- A case holds: finding, case against, graded claims, documents compared side by side, a
  connections web with graded links, a world map of places and routes, and footage with
  verification status.
- Graphic footage stays covered until the reader chooses to see it.
- Wrongdoing is attributed to named people, governments, organisations and policies, never to an
  ethnic, religious or national group as a whole.
- Base44 app: React, Vite, Tailwind. Login is required to search; shared cases and `/example` are public.
- Undecided: file upload for PDFs and scans (paste-text only today).

## Brand Commitments

- Name: PatternDecoder.
- The owner rejected the earlier dark "reading room" look in full; treat it as an anti-reference.
- The owner chose the "Exhibit binder" look. It is recorded in `DESIGN.md`.

## Evidence on Hand

- One real worked case, built from three checked sources: `src/lib/sampleCase.js` (Nashville Parthenon).
- No testimonials, user numbers or press. Do not invent any.

## Product Principles

1. Proof before persuasion: show the quote and the source, then the conclusion.
2. A grade is never hidden or softened; a guess must look like a guess.
3. The case against is part of the case.
4. A shared case must stand on its own for a reader who has never seen the app.
5. Works as well on a phone as on a computer.
