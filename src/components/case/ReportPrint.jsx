import React from "react";
import { DISCLAIMER, reportModel } from "@/lib/report";

const cite = (refs) => (refs.length ? ` (${refs.length === 1 ? "Exhibit" : "Exhibits"} ${refs.join(", ")})` : "");

// The printable report: hidden on screen, the only thing on the page when printing or saving as
// PDF. It renders the same model as the Markdown export.
export default function ReportPrint({ record }) {
  const m = reportModel(record);

  return (
    <article className="report-print hidden text-[11pt] leading-relaxed print:block">
      <header className="border-b pb-4">
        <div className="label-xs">PatternDecoder · Case file</div>
        <h1 className="mt-2 font-heading text-[26pt] leading-tight">{m.title}</h1>
        <div className="label-xs mt-2">{[m.lens, m.date, m.tally].filter(Boolean).join(" · ")}</div>
      </header>

      <section className="report-block mt-6 border p-4">
        <div className="label-xs">Finding</div>
        <p className="mt-2 font-heading text-[14pt] leading-snug">{m.finding}</p>
        {m.question ? <p className="mt-2 text-[9.5pt]">Question tested: {m.question}</p> : null}
        <p className="mt-3 text-[9pt]">{DISCLAIMER}</p>
      </section>

      {m.summary ? <p className="mt-5">{m.summary}</p> : null}
      {m.caseAgainst ? (
        <section className="report-block mt-5">
          <h2 className="font-heading text-[16pt]">The case against</h2>
          <p className="mt-2">{m.caseAgainst}</p>
        </section>
      ) : null}

      {m.grades.map((group) => (
        <section key={group.label} className="mt-6">
          <h2 className="font-heading text-[16pt]">{group.label}</h2>
          <p className="text-[9pt] ">{group.blurb}</p>
          <ul className="mt-2 space-y-2.5">
            {group.claims.map((claim, index) => (
              <li key={index} className="report-block border-t pt-2">
                <strong>{claim.text}</strong>{cite(claim.supports)}
                {claim.reason ? <div>{claim.reason}</div> : null}
                {claim.note ? <div className="text-[9pt]">{claim.note}</div> : null}
                {claim.disputes.length ? <div className="text-[9pt]">Against: {claim.disputes.length === 1 ? "Exhibit" : "Exhibits"} {claim.disputes.join(", ")}</div> : null}
                {claim.wouldSettle ? <div className="text-[9pt]">Would settle it: {claim.wouldSettle}</div> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {m.contradictions.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Documents compared</h2>
          {m.contradictions.map((item, index) => (
            <div key={index} className="report-block mt-3 border-t pt-3">
              <div className="font-heading text-[13pt]">{item.title}</div>
              {[item.a, item.b].map((side, n) => (
                <p key={n} className="mt-2 border p-2">
                  <strong className="block text-[8pt] uppercase tracking-wide">Exhibit {side.ref}</strong>
                  “{side.quote}”
                  <span className="block text-[9pt]">{side.source}</span>
                </p>
              ))}
              {item.conflict ? <p className="mt-1.5"><strong>What differs:</strong> {item.conflict}</p> : null}
              {item.ordinary ? <p className="mt-1"><strong>Ordinary explanation:</strong> {item.ordinary}</p> : null}
            </div>
          ))}
        </section>
      ) : null}

      {m.links.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Connections</h2>
          <ul className="mt-2 space-y-1">
            {m.links.map((link, index) => (
              <li key={index}>{link.text} <span className="text-[9pt]">({link.grade}){cite(link.refs)}</span></li>
            ))}
          </ul>
        </section>
      ) : null}

      {m.places.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Places</h2>
          <ul className="mt-2 space-y-1">
            {m.places.map((place, index) => (
              <li key={index}><strong>{place.name}</strong>{place.date ? ` (${place.date})` : ""}: {place.what}</li>
            ))}
            {m.routes.map((route, index) => (
              <li key={`r${index}`}>{route.text} <span className="text-[9pt]">({route.grade})</span></li>
            ))}
          </ul>
        </section>
      ) : null}

      {m.videos.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Footage</h2>
          <ul className="mt-2 space-y-1.5">
            {m.videos.map((video, index) => (
              <li key={index} className="report-block">
                <strong>{video.title}</strong>{video.by ? `, ${video.by}` : ""}. {video.status}.{video.graphic ? " Graphic." : ""} {video.shows}
                <span className="block text-[9pt]">{video.url}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {m.followups.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Follow-up searches</h2>
          <ul className="mt-2 space-y-2">
            {m.followups.map((item, index) => (
              <li key={index} className="report-block">
                <strong>{item.query}:</strong> {item.finding}
                {item.caseAgainst ? <div className="text-[9.5pt]">The case against: {item.caseAgainst}</div> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {m.openQuestions.length ? (
        <section className="mt-6">
          <h2 className="font-heading text-[16pt]">Still open</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {m.openQuestions.map((question, index) => <li key={index}>{question}</li>)}
          </ul>
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="font-heading text-[16pt]">Sources</h2>
        <ol className="mt-2 space-y-2 text-[9.5pt]">
          {m.documents.map((doc) => (
            <li key={doc.ref} className="report-block">
              [{doc.ref}] {doc.title}{doc.by ? `, ${doc.by}` : ""}. {doc.kind}. {doc.origin}
              {doc.url ? <span className="block">{doc.url}</span> : null}
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-8 border-t pt-3 text-[9pt]">{DISCLAIMER}</footer>
    </article>
  );
}
