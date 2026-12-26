import React from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { checkLabel, docKind, docNumber, docOrigin } from "@/lib/caseModel";

export default function DocumentList({ record }) {
  const docs = record.documents || [];
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-baseline justify-between gap-4 border-b border-border bg-secondary px-4 py-3 sm:px-6">
        <h2 className="text-lg font-bold">Sources</h2>
        <span className="label-xs text-muted-foreground">{docs.length} {docs.length === 1 ? "document" : "documents"}</span>
      </div>
      <ol className="divide-y divide-border">
        {docs.map((doc) => (
          <li key={doc.id} className="grid gap-x-4 gap-y-1 px-4 py-4 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:px-6">
            <span className="label-xs self-start justify-self-start rounded-sm bg-sticker px-2 py-0.5 uppercase tracking-wide text-sticker-foreground">
              Exhibit {docNumber(doc)}
            </span>
            <div className="min-w-0">
              {doc.url ? (
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-semibold leading-snug underline-offset-2 hover:underline"
                >
                  {doc.title} <ExternalLink className="inline h-3.5 w-3.5 -translate-y-px text-link" aria-hidden="true" />
                </a>
              ) : (
                <span className="font-semibold leading-snug">{doc.title}</span>
              )}
              <div className="mt-0.5 text-[13.5px] text-muted-foreground">
                {[doc.author, doc.date, docKind(doc), docOrigin(doc)].filter(Boolean).join(" · ")}
              </div>
              {doc.status === "blocked" ? (
                <div className="mt-1 text-[13.5px] text-muted-foreground">
                  The page could not be opened automatically, so its quotations are unchecked.
                </div>
              ) : null}
              {doc.passages?.length ? (
                <details className="group mt-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1 text-[13.5px] font-semibold text-link [&::-webkit-details-marker]:hidden">
                    <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
                    {doc.passages.length} {doc.passages.length === 1 ? "passage" : "passages"}
                  </summary>
                  <ul className="mt-3 grid gap-3">
                    {doc.passages.map((passage, index) => (
                      <li key={index} className="rounded border border-border bg-secondary p-3">
                        <p className="quote max-w-[75ch] text-[16px] leading-relaxed">“{passage.text}”</p>
                        <p className="mt-1.5 text-[13px] text-muted-foreground">
                          {[passage.locator, checkLabel(passage.check, doc)].filter(Boolean).join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {doc.origin === "archive" ? (
                    <p className="mt-2 text-[13px] text-muted-foreground">
                      Read by machine from a scanned book, so spelling errors are the scan's. Open the
                      source to see the printed page.
                    </p>
                  ) : null}
                </details>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
