import React from "react";
import { Check, ExternalLink, FileText, TriangleAlert } from "lucide-react";
import { checkLabel, docKind, docNumber, docOrigin, shortQuote } from "@/lib/caseModel";

// One quoted source, labelled like a court exhibit. Yellow sticker for evidence that backs a
// claim, blue for evidence against it.
export default function Exhibit({ doc, quote, check, against = false, label }) {
  if (!doc) return null;
  const confirmed = check === "found" || doc.origin === "archive";
  return (
    <figure className="relative min-w-0 rounded border border-border bg-secondary px-4 pb-4 pt-6 sm:px-5">
      <span className={`sticker ${against ? "sticker-against" : ""}`}>
        {label || `${against ? "Against" : "Exhibit"} ${docNumber(doc)}`}
      </span>
      {quote ? (
        <blockquote className="quote text-[18px] leading-snug sm:text-[20px]">“{shortQuote(quote)}”</blockquote>
      ) : (
        <p className="text-sm text-muted-foreground">No passage was captured from this source.</p>
      )}
      <figcaption className="mt-3 grid gap-0.5 text-[13.5px] text-muted-foreground">
        <b className="text-foreground">{[doc.title, doc.date].filter(Boolean).join(", ")}</b>
        <span>{[doc.author, docKind(doc), docOrigin(doc)].filter(Boolean).join(" · ")}</span>
        {quote ? (
          <span className={`mt-1 inline-flex items-center gap-1.5 font-semibold ${confirmed ? "" : "text-muted-foreground"}`} style={confirmed ? { color: "hsl(var(--grade-verified))" } : undefined}>
            {confirmed ? <Check className="h-4 w-4" aria-hidden="true" /> : doc.origin === "upload" ? <FileText className="h-4 w-4" aria-hidden="true" /> : <TriangleAlert className="h-4 w-4" aria-hidden="true" />}
            {checkLabel(check, doc)}
          </span>
        ) : null}
        {doc.url ? (
          <a href={doc.url} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-1.5 font-semibold text-link underline underline-offset-2">
            Open the source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </figcaption>
    </figure>
  );
}
