import React from "react";
import VerdictBadge from "./VerdictBadge";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta, verdictMeta } from "@/lib/grades";
import { DISCLAIMER } from "@/lib/report";

// What a reader meets first: the verdict on the theory, the finding, how the claims split across
// the three grades, where the theory comes from and the strongest case against it, before any of
// the evidence.
export default function CaseHeader({ record }) {
  const counts = gradeCounts(record.claims);
  const total = Math.max(1, (record.claims || []).length);
  const verdict = verdictMeta(record.verdict);

  return (
    <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="rounded-md border border-border/60 bg-card/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="label-xs text-muted-foreground/55">What the documents show</span>
          <VerdictBadge verdict={record.verdict} />
        </div>
        <p className="mt-3 font-heading text-[22px] leading-snug sm:text-2xl">{record.finding}</p>
        {verdict ? (
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground/75">{verdict.blurb}</p>
        ) : null}

        <div className="mt-5 flex h-1.5 overflow-hidden rounded-full bg-secondary">
          {GRADE_ORDER.map((grade) =>
            counts[grade] ? (
              <span key={grade} style={{ width: `${(counts[grade] / total) * 100}%`, background: gradeColor(grade) }} />
            ) : null
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
          {GRADE_ORDER.map((grade) => (
            <span key={grade} className="label-xs" style={{ color: gradeColor(grade) }}>
              {counts[grade]} {gradeMeta(grade).label}
            </span>
          ))}
        </div>
        {record.summary ? (
          <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">{record.summary}</p>
        ) : null}
        {record.kernel || record.origin ? (
          <div className="mt-5 grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
            {record.kernel ? (
              <div>
                <div className="label-xs text-muted-foreground/55">What is on the record</div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/85">{record.kernel}</p>
              </div>
            ) : null}
            {record.origin ? (
              <div>
                <div className="label-xs text-muted-foreground/55">Where the theory comes from</div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/85">{record.origin}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-5">
        {record.case_against ? (
          <div className="rounded-md border border-border/60 bg-card/40 p-5">
            <div className="label-xs text-muted-foreground/55">The case against the theory</div>
            <p className="mt-3 text-[14px] leading-relaxed text-foreground/85">{record.case_against}</p>
          </div>
        ) : null}
        {record.question ? (
          <div className="rounded-md border border-border/60 p-5">
            <div className="label-xs text-muted-foreground/55">Question tested</div>
            <p className="mt-2 text-[14px] leading-relaxed text-foreground/85">{record.question}</p>
            <p className="mt-4 font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/55">
              {DISCLAIMER}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
