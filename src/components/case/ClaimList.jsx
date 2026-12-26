import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import GradeBadge from "./GradeBadge";
import Exhibit from "./Exhibit";
import { bestPassage } from "@/lib/caseModel";
import { GRADE_ORDER, gradeCounts, gradeMeta } from "@/lib/grades";

// Findings: the claims on the left, and for the selected claim the quotes that back or dispute
// it on the right. On a phone the two stack, and choosing a claim scrolls to its exhibits.
export default function ClaimList({ record }) {
  const claims = useMemo(() => record.claims || [], [record]);
  const docs = record.documents || [];
  const counts = useMemo(() => gradeCounts(claims), [claims]);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(claims[0]?.id || null);
  const detail = useRef(null);
  const list = useRef(null);
  const scrollTo = (ref) => ref.current?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });

  useEffect(() => {
    setFilter("all");
    setSelectedId(claims[0]?.id || null);
  }, [claims]);

  const shown = claims.filter((claim) => filter === "all" || claim.grade === filter);
  const selected = claims.find((claim) => claim.id === selectedId) || shown[0] || null;
  const byId = (id) => docs.find((doc) => doc.id === id);
  const number = (claim) => claims.indexOf(claim) + 1;

  const choose = (id) => {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => scrollTo(detail));
    }
  };

  if (!claims.length) {
    return <p className="panel p-5 text-muted-foreground">No claims could be drawn from the documents found.</p>;
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section ref={list} aria-label="Claims" className="panel scroll-mt-28 overflow-hidden">
        <div role="tablist" aria-label="Filter claims by grade" className="flex gap-1 overflow-x-auto border-b border-border bg-secondary p-2">
          {[{ key: "all", label: "All", count: claims.length }, ...GRADE_ORDER.map((key) => ({ key, label: gradeMeta(key).label, count: counts[key] }))].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={`whitespace-nowrap rounded px-3 py-1.5 text-sm transition-colors ${
                filter === item.key ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {item.label} <span className="tabular-nums opacity-75">{item.count}</span>
            </button>
          ))}
        </div>
        <table className="w-full border-collapse text-[14.5px]">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="w-px px-3 py-2.5 text-right label-xs">No.</th>
              <th className="px-3 py-2.5 label-xs">Claim</th>
              <th className="px-3 py-2.5 label-xs">Grade</th>
              <th className="hidden w-px px-3 py-2.5 text-right label-xs sm:table-cell">Exhibits</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((claim) => {
              const on = selected?.id === claim.id;
              return (
                <tr
                  key={claim.id}
                  tabIndex={0}
                  aria-selected={on}
                  onClick={() => choose(claim.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      choose(claim.id);
                    }
                  }}
                  className={`cursor-pointer border-b border-border/70 align-top last:border-b-0 ${
                    on ? "bg-sticker/20 shadow-[inset_0_0_0_2px_hsl(var(--sticker))]" : "hover:bg-secondary"
                  }`}
                >
                  <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">{number(claim)}</td>
                  <td className="px-3 py-3">{claim.text}</td>
                  <td className="px-3 py-3"><GradeBadge grade={claim.grade} /></td>
                  <td className="hidden px-3 py-3 text-right tabular-nums text-muted-foreground sm:table-cell">
                    {(claim.supports || []).length + (claim.disputes || []).length}
                  </td>
                </tr>
              );
            })}
            {!shown.length ? (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">No claims with this grade.</td></tr>
            ) : null}
          </tbody>
        </table>
      </section>

      {selected ? (
        <section ref={detail} aria-live="polite" className="panel scroll-mt-28 p-4 sm:p-6 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto">
          <button type="button" onClick={() => scrollTo(list)} className="mb-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-link lg:hidden">
            <ArrowUp className="h-4 w-4" aria-hidden="true" /> Back to the claims
          </button>
          <GradeBadge grade={selected.grade} />
          <h2 className="mt-2.5 text-[22px] font-bold leading-tight tracking-tight">{selected.text}</h2>
          <p className="mt-2 max-w-[70ch] text-muted-foreground">
            {[selected.reason, selected.grade_note].filter(Boolean).join(" ")}
          </p>
          {selected.from ? (
            <p className="mt-2 text-[13.5px] text-muted-foreground">Added by the follow-up search “{selected.from}”.</p>
          ) : null}
          <div className="mt-6 grid gap-5">
            {(selected.supports || []).map((id) => {
              const doc = byId(id);
              const passage = bestPassage(doc, selected.text);
              return <Exhibit key={id} doc={doc} quote={passage?.text} check={passage?.check} />;
            })}
            {(selected.disputes || []).map((id) => {
              const doc = byId(id);
              const passage = bestPassage(doc, selected.text);
              return <Exhibit key={`x${id}`} doc={doc} quote={passage?.text} check={passage?.check} against />;
            })}
            {!(selected.supports || []).length && !(selected.disputes || []).length ? (
              <p className="rounded border border-dashed border-input p-4 text-muted-foreground">
                No document found supports or disputes this claim.
              </p>
            ) : null}
          </div>
          {selected.would_settle ? (
            <dl className="mt-6 border-t border-border pt-4">
              <dt className="label-xs text-muted-foreground">What would settle it</dt>
              <dd className="mt-0.5">{selected.would_settle}</dd>
            </dl>
          ) : null}
        </section>
      ) : null}

      {(record.open_questions || []).length ? (
        <section className="panel p-4 sm:p-6 lg:col-span-2">
          <h2 className="text-lg font-bold">Still open</h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 marker:font-semibold marker:text-muted-foreground">
            {record.open_questions.map((question, index) => (
              <li key={index} className="max-w-[80ch] pl-1">{question}</li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
