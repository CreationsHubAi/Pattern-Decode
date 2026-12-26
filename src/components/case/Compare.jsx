import React from "react";
import { ExternalLink } from "lucide-react";
import { checkLabel, docKind, docNumber, docOrigin } from "@/lib/caseModel";

function Side({ side, doc }) {
  if (!doc) return null;
  return (
    <div className="flex min-w-0 flex-col rounded-md border border-border/60 bg-card/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="label-xs text-primary/80">
          Source {docNumber(doc)} · {docKind(doc)}
        </span>
        {doc.date ? <span className="label-xs text-muted-foreground/60">{doc.date}</span> : null}
      </div>
      <blockquote className="mt-3 flex-1 border-l-2 border-primary/50 pl-3 font-heading text-[19px] leading-snug">
        “{side.quote}”
      </blockquote>
      <div className="mt-4 text-[13px] leading-snug text-foreground/85">{doc.title}</div>
      <div className="mt-1 text-[12px] text-muted-foreground/70">
        {[doc.author, docOrigin(doc)].filter(Boolean).join(" · ")}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] tracking-wide text-muted-foreground/60">
          {checkLabel(side.check, doc)}
        </span>
        {doc.url ? (
          <a
            href={doc.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 label-xs text-primary hover:opacity-80"
          >
            Open the source <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

// Two documents on one fact, quoted side by side, with what differs and the most ordinary way
// both could be true.
export default function Compare({ record }) {
  const docs = record.documents || [];
  const items = record.contradictions || [];
  const byId = (id) => docs.find((doc) => doc.id === id);

  if (!items.length) {
    return (
      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
        No two documents found for this case contradict each other on a fact. The sources are listed
        below; add a document of your own to a new search to compare it against them.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {items.map((item) => (
        <article key={item.id}>
          <h3 className="font-heading text-2xl leading-snug">{item.title}</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Side side={item.a} doc={byId(item.a?.doc)} />
            <Side side={item.b} doc={byId(item.b?.doc)} />
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {item.conflict ? (
              <div className="rounded-md border border-border/60 p-4">
                <div className="label-xs text-muted-foreground/55">What differs</div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/85">{item.conflict}</p>
              </div>
            ) : null}
            {item.ordinary_explanation ? (
              <div className="rounded-md border border-border/60 p-4">
                <div className="label-xs text-muted-foreground/55">The ordinary explanation</div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/85">{item.ordinary_explanation}</p>
              </div>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
