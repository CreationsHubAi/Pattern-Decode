import React from "react";
import { docNumber } from "@/lib/caseModel";

// A numbered pointer to a source. Opens the source itself when it has an address.
export default function DocRef({ doc, against = false }) {
  if (!doc) return null;
  const className =
    "inline-flex max-w-full items-center gap-1.5 rounded-sm border border-border bg-secondary px-2 py-1 text-[13px] leading-none text-foreground transition-colors hover:border-primary";
  const body = (
    <>
      <span className={`font-bold ${against ? "text-link" : ""}`}>{against ? "Against" : "Exhibit"} {docNumber(doc)}</span>
      <span className="truncate text-muted-foreground">{doc.title}</span>
    </>
  );
  return doc.url ? (
    <a href={doc.url} target="_blank" rel="noreferrer noopener" title={doc.title} className={className}>
      {body}
    </a>
  ) : (
    <span title={doc.title} className={className}>{body}</span>
  );
}
