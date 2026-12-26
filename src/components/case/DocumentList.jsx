import React from "react";
import { ExternalLink } from "lucide-react";
import { checkLabel, docKind, docNumber, docOrigin } from "@/lib/caseModel";

export default function DocumentList({ record }) {
  const docs = record.documents || [];
  return (
    <section>
      <div className="flex items-end justify-between gap-4 border-b border-border/60 pb-2">
        <h3 className="font-heading text-xl">Sources</h3>
        <span className="label-xs text-muted-foreground/50">{docs.length} documents</span>
      </div>
      <ol className="mt-2 divide-y divide-border/50">
        {docs.map((doc) => (
          <li key={doc.id} className="grid gap-x-4 gap-y-1 py-4 sm:grid-cols-[2rem_minmax(0,1fr)]">
            <span className="font-mono text-[12px] text-primary/80">{docNumber(doc)}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-baseline gap-1.5 text-[15px] leading-snug hover:text-primary"
                  >
                    {doc.title} <ExternalLink className="h-3 w-3 shrink-0 translate-y-0.5 text-muted-foreground/60" />
                  </a>
                ) : (
                  <span className="text-[15px] leading-snug">{doc.title}</span>
                )}
              </div>
              <div className="mt-1 text-[12.5px] text-muted-foreground/75">
                {[doc.author, doc.date, docKind(doc), docOrigin(doc)].filter(Boolean).join(" · ")}
              </div>
              {doc.status === "blocked" ? (
                <div className="mt-1 font-mono text-[10.5px] tracking-wide text-muted-foreground/60">
                  The page could not be opened automatically, so its quotations are unchecked.
                </div>
              ) : null}
              {doc.passages?.length ? (
                <details className="mt-2">
                  <summary className="cursor-pointer label-xs text-muted-foreground/60 hover:text-foreground">
                    {doc.passages.length} {doc.passages.length === 1 ? "passage" : "passages"}
                  </summary>
                  <ul className="mt-2 space-y-2.5">
                    {doc.passages.map((passage, index) => (
                      <li key={index} className="border-l border-border pl-3">
                        <p className="text-[13.5px] leading-relaxed text-foreground/85">“{passage.text}”</p>
                        <p className="mt-1 font-mono text-[10.5px] tracking-wide text-muted-foreground/55">
                          {[passage.locator, checkLabel(passage.check, doc)].filter(Boolean).join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {doc.origin === "archive" ? (
                    <p className="mt-2 text-[12px] text-muted-foreground/60">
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
