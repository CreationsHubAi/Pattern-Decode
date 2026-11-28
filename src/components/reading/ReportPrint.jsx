import React from "react";
import { DISCLAIMER, reportModel } from "@/lib/report";

// The printable report: hidden on screen, the only thing on the page when printing or saving as
// PDF. It renders the same model as the Markdown export.
export default function ReportPrint({ reading }) {
  const m = reportModel(reading);

  return (
    <article className="report-print hidden text-[11pt] leading-relaxed print:block">
      <header className="border-b pb-4">
        <div className="label-xs">PatternDecoder · Reading</div>
        <h1 className="mt-2 font-heading text-[26pt] leading-tight">{m.title}</h1>
        <div className="label-xs mt-2">{[m.domain, m.date, m.counts].filter(Boolean).join(" · ")}</div>
      </header>

      <section className="report-block mt-6 border p-4">
        <div className="label-xs">Verdict · {m.verdict.label} · {m.confidence}</div>
        {m.verdict.statement ? <p className="mt-2">{m.verdict.statement}</p> : null}
        {m.verdict.whatWouldChangeIt ? (
          <p className="mt-2">
            <strong>What would move this:</strong> {m.verdict.whatWouldChangeIt}
          </p>
        ) : null}
        <p className="mt-3 text-[9pt] italic">{DISCLAIMER}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-[16pt]">The reading</h2>
        {m.thesis ? <p className="mt-2 font-heading text-[13pt]">{m.thesis}</p> : null}
        {m.summary ? <p className="mt-2">{m.summary}</p> : null}
      </section>

      {m.lineage.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Documented lineage</h2>
          <ul className="mt-2 space-y-1.5">
            {m.lineage.map((item, index) => (
              <li key={index} className="report-block">
                {item.from} — <em>{item.relation}</em> — {item.to}
                {item.citation ? (
                  <span className="block text-[9pt]">
                    {item.citation}
                    {item.citationUrl ? ` · ${item.citationUrl}` : ""}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {m.comparisons.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Visual comparisons</h2>
          <div className="mt-2 space-y-3">
            {m.comparisons.map((item, index) => (
              <div key={index} className="report-block border-l-2 pl-3">
                <div className="font-medium">
                  {item.from} ↔ {item.to} <span className="text-[9pt]">({item.confidence}%)</span>
                </div>
                {item.shared ? <div><strong>Shared:</strong> {item.shared}</div> : null}
                {item.differing ? <div><strong>Differs:</strong> {item.differing}</div> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="font-heading text-[16pt]">Evidence</h2>
        <div className="mt-2 space-y-4">
          {m.nodes.map((node, index) => (
            <div key={index} className="report-block border-t pt-3">
              <div className="flex gap-4">
                {node.imageUrl ? (
                  <img src={node.imageUrl} alt="" className="h-20 w-20 shrink-0 object-contain" />
                ) : null}
                <div className="min-w-0">
                  <div className="font-heading text-[13pt]">{node.label}</div>
                  <div className="label-xs">{node.type} · {node.media}</div>
                  {node.artifact ? <div className="mt-1 text-[9.5pt]">{node.artifact}</div> : null}
                </div>
              </div>
              {node.features ? <p className="mt-1.5"><strong>Observable features:</strong> {node.features}</p> : null}
              {node.lineage ? <p className="mt-1"><strong>Documented lineage:</strong> {node.lineage}</p> : null}
              {node.evidence ? <p className="mt-1"><strong>Observed:</strong> {node.evidence}</p> : null}
              {node.significance ? <p className="mt-1"><strong>Significance:</strong> {node.significance}</p> : null}
              {node.source ? (
                <p className="mt-1 text-[9pt]">
                  Source: {node.source}
                  {node.sourceUrl ? ` · ${node.sourceUrl}` : ""}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {m.sources.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Sources</h2>
          <ul className="mt-2 space-y-1 text-[9.5pt]">
            {m.sources.map((source, index) => (
              <li key={index}>
                {source.title}
                {source.url ? ` · ${source.url}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="mt-8 border-t pt-3 text-[9pt] italic">{DISCLAIMER}</footer>
    </article>
  );
}
