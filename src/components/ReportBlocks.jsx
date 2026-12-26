import React from "react";
import { Check } from "lucide-react";
import { StandingChip } from "@/components/Bits";

function Marks({ sources, numberOf }) {
  if (!sources?.length) return null;
  return (
    <sup className="ml-1 whitespace-nowrap text-[11px] font-semibold text-primary">
      {sources.map((source) => <a key={source.id + source.url} href={`#source-${numberOf(source)}`} className="hover:underline">[{numberOf(source)}]</a>)}
    </sup>
  );
}

// One block of a report as readers see it. The editor shows the same thing while you write.
export function BlockView({ item, numberOf }) {
  if (item.type === "heading") return <h2 className="mt-10 text-2xl font-semibold tracking-tight">{item.text}</h2>;
  if (item.type === "text") {
    return String(item.text || "").split(/\n{2,}/).filter(Boolean).map((paragraph, index) => (
      <p key={index} className="mt-4 whitespace-pre-line text-[17px] leading-[1.75]">{paragraph}</p>
    ));
  }
  if (item.type === "claim") {
    return (
      <div className="mt-4 rounded-2xl border p-4" style={{ borderColor: `hsl(var(--st-${item.standing}) / 0.3)`, background: `hsl(var(--st-${item.standing}) / 0.06)` }}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-[16px] font-semibold leading-snug">{item.text}<Marks sources={item.sources} numberOf={numberOf} /></p>
          <StandingChip standing={item.standing} />
        </div>
        {item.note ? <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{item.note}</p> : null}
      </div>
    );
  }
  if (item.type === "quote") {
    return (
      <blockquote className="mt-5 border-l-4 border-primary/50 pl-5">
        <p className="text-[18px] italic leading-relaxed">“{item.text}”<Marks sources={item.sources} numberOf={numberOf} /></p>
        <footer className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          {item.sources?.[0]?.title}
          {item.confirmed ? <span className="inline-flex items-center gap-1 text-st-established"><Check className="h-3.5 w-3.5" aria-hidden="true" /> wording confirmed on the page</span> : null}
        </footer>
      </blockquote>
    );
  }
  if (item.type === "image") {
    return (
      <figure className="mt-6">
        <img src={item.file} alt={item.title} loading="lazy" className="w-full rounded-2xl border border-border" />
        <figcaption className="mt-2 text-[13px] text-muted-foreground">{item.title}{item.credit ? ` · ${item.credit}` : ""}{item.url ? <> · <a href={item.url} target="_blank" rel="noreferrer noopener" className="text-primary hover:underline">source</a></> : null}</figcaption>
      </figure>
    );
  }
  if (item.type === "video") {
    return (
      <figure className="mt-6">
        {item.embed ? (
          <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-muted">
            <iframe src={item.embed} title={item.title} className="h-full w-full" allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen loading="lazy" />
          </div>
        ) : item.thumb ? <img src={item.thumb} alt="" className="w-full rounded-2xl border border-border" loading="lazy" /> : null}
        <figcaption className="mt-2 text-[13px] text-muted-foreground">{item.title}{item.credit ? ` · ${item.credit}` : ""} · <a href={item.url} target="_blank" rel="noreferrer noopener" className="text-primary hover:underline">watch at the source</a></figcaption>
      </figure>
    );
  }
  return null;
}

export function SourceList({ list }) {
  if (!list.length) return null;
  return (
    <section className="mt-12 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">Sources</h2>
      <ol className="mt-3 space-y-2">
        {list.map((source, index) => (
          <li key={index} id={`source-${index + 1}`} className="flex gap-3 text-[14px] leading-relaxed">
            <span className="w-7 shrink-0 text-right font-semibold text-primary">[{index + 1}]</span>
            <span className="min-w-0">
              {[source.author, source.title, source.date].filter(Boolean).join(". ")}. <span className="text-muted-foreground">{source.from}.</span>{" "}
              {source.url ? <a href={source.url} target="_blank" rel="noreferrer noopener" className="break-all text-primary hover:underline">{source.url}</a> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
