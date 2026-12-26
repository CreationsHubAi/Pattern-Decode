# PatternDecoder: vision

PatternDecoder is a research tool for testing suspicions about hidden history, corruption,
secret societies, war and propaganda against the documents themselves.

## What it does

1. **Search.** The user names what they suspect. The app restates it as a neutral question and
   looks for sources on both sides: original records (scanned books, court filings, declassified
   files), official statements, reporting, and footage. The user can paste documents of their own.
2. **Compare.** Quotes from different documents are set side by side. Each comparison says what
   differs and gives the ordinary explanation next to it.
3. **Grade.** Every claim gets its own grade:
   - **Verified**: two or more independent sources, with a quote confirmed on the page.
   - **Up for debate**: one credible source, or sources that disagree.
   - **Speculation**: an inference, or a claim no document found supports.
4. **Connect.** People, institutions, events and documents are drawn as a web. Each link carries a grade.
5. **Map.** Places in the case go on a world map, joined only where a document records a link.
6. **Footage.** Video is listed with date, place, publisher and how far its origin is confirmed.
   Graphic footage stays covered until the reader chooses to see it.

## Rules the app keeps

- Only real sources. Every page is opened and every quote is checked; dead links and quotes that
  cannot be found are dropped.
- Grades are set by rule in `base44/shared/investigation.ts`, not by the model's confidence.
  Opinion pieces and social posts never count towards a grade.
- The app tests the theory. It always shows the strongest case against it.
- Wrongdoing is attributed to named people, governments, organisations and policies, never to an
  ethnic, religious or national group as a whole.
- A link on the web or the map is not proof of intent or coordination.

## Where things live

- `base44/functions/investigate`: the pipeline (plan, gather, check, weigh, grade).
- `base44/shared/investigation.ts`: the grading and checking rules, tested in `tests/`.
- `base44/entities/Investigation.jsonc`: a saved case, private to its owner until published.
- `src/components/case`: the screens. `src/lib/sampleCase.js`: the worked example at `/example`.
