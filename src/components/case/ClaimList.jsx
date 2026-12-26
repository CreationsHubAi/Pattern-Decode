import React, { useMemo, useState } from "react";
import GradeBadge from "./GradeBadge";
import DocRef from "./DocRef";
import { CLAIM_ROLES } from "@/lib/caseModel";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta } from "@/lib/grades";

function Refs({ label, ids, docs }) {
  const list = (ids || []).map((id) => docs.find((doc) => doc.id === id)).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="mt-3">
      <div className="label-xs text-muted-foreground/50">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {list.map((doc) => (
          <DocRef key={doc.id} doc={doc} />
        ))}
      </div>
    </div>
  );
}

export default function ClaimList({ record }) {
  const claims = useMemo(() => record.claims || [], [record]);
  const docs = record.documents || [];
  const counts = useMemo(() => gradeCounts(claims), [claims]);
  const [grade, setGrade] = useState("all");
  const shown = GRADE_ORDER.filter((key) => grade === "all" || grade === key);

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setGrade("all")}
          className={`rounded-full border px-3 py-1.5 label-xs transition-colors ${
            grade === "all" ? "border-primary/60 bg-primary/10 text-primary" : "border-border/70 text-muted-foreground hover:text-foreground"
          }`}
        >
          All claims · {claims.length}
        </button>
        {GRADE_ORDER.map((key) => {
          const active = grade === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setGrade(active ? "all" : key)}
              disabled={!counts[key]}
              className="rounded-full border px-3 py-1.5 label-xs transition-colors disabled:opacity-35"
              style={{
                color: gradeColor(key),
                borderColor: `hsl(var(${gradeMeta(key).token}) / ${active ? 0.7 : 0.3})`,
                background: active ? `hsl(var(${gradeMeta(key).token}) / 0.12)` : "transparent",
              }}
            >
              {gradeMeta(key).label} · {counts[key]}
            </button>
          );
        })}
      </div>

      {shown.map((key) => {
        const group = claims.filter((claim) => claim.grade === key);
        if (!group.length) return null;
        return (
          <section key={key} className="mt-7">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border/60 pb-2">
              <h3 className="font-heading text-xl" style={{ color: gradeColor(key) }}>
                {gradeMeta(key).label}
              </h3>
              <p className="text-[12.5px] text-muted-foreground/70">{gradeMeta(key).blurb}</p>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
              {group.map((claim) => (
                <article
                  key={claim.id}
                  className="min-w-0 rounded-md border border-border/60 bg-card/30 p-4"
                  style={{ borderLeft: `2px solid ${gradeColor(key)}` }}
                >
                  {CLAIM_ROLES[claim.role] ? (
                    <div className={`label-xs mb-1.5 ${claim.role === "theory" ? "text-primary/70" : "text-muted-foreground/50"}`}>
                      {CLAIM_ROLES[claim.role]}
                    </div>
                  ) : null}
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-[15px] font-medium leading-snug">{claim.text}</h4>
                    <GradeBadge grade={claim.grade} />
                  </div>
                  {claim.reason ? (
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{claim.reason}</p>
                  ) : null}
                  {claim.contradicted ? (
                    <p className="mt-2 font-mono text-[11px] leading-relaxed" style={{ color: "hsl(var(--grade-contradicted))" }}>
                      Contradicted: independent sources, one with its wording confirmed, say otherwise.
                    </p>
                  ) : null}
                  {claim.grade_note ? (
                    <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted-foreground/70">{claim.grade_note}</p>
                  ) : null}
                  <Refs label="Backed by" ids={claim.supports} docs={docs} />
                  <Refs label="Disputed by" ids={claim.disputes} docs={docs} />
                  {claim.would_settle ? (
                    <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground/75">
                      <span className="label-xs mr-2 text-muted-foreground/50">Would settle it</span>
                      {claim.would_settle}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {record.open_questions?.length ? (
        <section className="mt-8 rounded-md border border-dashed border-border/70 p-5">
          <div className="label-xs text-muted-foreground/55">Still open</div>
          <ul className="mt-3 space-y-2">
            {record.open_questions.map((question, index) => (
              <li key={index} className="flex gap-3 text-[13.5px] leading-relaxed text-foreground/85">
                <span className="font-mono text-[11px] text-primary/70">{index + 1}</span>
                {question}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
