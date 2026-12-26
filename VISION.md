# PatternDecoder: vision

PatternDecoder tests conspiracy theories against the documents themselves. Some conspiracy
theories turned out to be true and are now on the record; many are false; most are a mix. The app
does not set out to confirm a theory or to debunk it. It finds out which parts hold up.

## What it does

1. **Name the theory.** The user types a conspiracy theory in their own words. The app restates it
   as a neutral question and looks for sources on both sides: original records (declassified
   files, inquiry transcripts, court filings, scanned books), official statements, reporting, and
   footage. The user can paste documents of their own.
2. **Split.** The theory is broken into the separate claims it makes, from the checkable facts it
   starts from to the hidden plan or cover-up it ends with. The claims of the established account
   are listed next to them.
3. **Compare.** Quotes from different documents are set side by side. Each comparison says what
   differs and gives the ordinary explanation next to it.
4. **Grade.** Every claim gets its own grade:
   - **Verified**: two or more independent sources, with a quote confirmed on the page.
   - **Up for debate**: one credible source, or sources that disagree.
   - **Speculation**: an inference, or a claim no document found supports.

   A claim nothing supports is also marked **Contradicted** when the sources against it would be
   enough to verify a claim.
5. **Verdict.** The theory as a whole gets a verdict, counted from the grades of its own claims:
   - **Borne out by the record**: at least two thirds of its claims verified, none contradicted.
   - **Part documented, part not**: some of its claims verified.
   - **Still contested**: credible support, nothing verified.
   - **No support found**: no document backs it. That is not proof it is false.
   - **Contradicted by the record**: nothing verified, and at least half its claims contradicted.
6. **Trace.** The case says where the theory comes from, as far as the documents show, and which
   documented facts it grew out of.
7. **Connect, map, footage.** People, institutions, events and documents are drawn as a web, each
   link with a grade. Places go on a world map, joined only where a document records a link.
   Video is listed with date, place, publisher and how far its origin is confirmed; graphic
   footage stays covered until the reader chooses to see it.

## Rules the app keeps

- Only real sources. Every page is opened and every quote is checked; dead links and quotes that
  cannot be found are dropped.
- Grades and verdicts are set by rule in `base44/shared/investigation.ts`, not by the model's
  confidence. Opinion pieces and social posts never count towards a grade.
- The official account gets no benefit of the doubt, and neither does the theory. Both are weighed
  on the documents. The app always shows the strongest case against the theory.
- A verdict speaks only for the documents found in that case.
- The theory and the people who hold it are never mocked.
- Wrongdoing is attributed to named people, governments, organisations and policies, never to an
  ethnic, religious or national group as a whole.
- An allegation against a person is reported as an allegation. Nobody is said to have committed a
  crime unless a court or official inquiry found it.
- A link on the web or the map is not proof of intent or coordination.

## Where things live

- `base44/functions/investigate`: the pipeline (plan, gather, check, weigh, grade).
- `base44/shared/investigation.ts`: the grading, contradiction and verdict rules, tested in `tests/`.
- `base44/entities/Investigation.jsonc`: a saved case, private to its owner until published.
- `src/components/case`: the screens. `src/lib/sampleCase.js`: the worked example at `/example`.
