import React from "react";
import { docNumber } from "@/lib/caseModel";

// A numbered pointer to a source, e.g. [2]. Opens the source itself when it has an address.
export default function DocRef({ doc }) {
  if (!doc) return null;
  const className =
    "inline-flex max-w-full items-center gap-1.5 rounded-sm border border-border/70 px-2 py-1 text-[12px] leading-none text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";
  const body = (
    <>
      <span className="font-mono text-[10.5px] text-primary/80">{docNumber(doc)}</span>
      <span className="truncate">{doc.title}</span>
      {doc.date ? <span className="shrink-0 text-muted-foreground/60">{doc.date}</span> : null}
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
