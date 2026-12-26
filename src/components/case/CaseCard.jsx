import React from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { LENS_LABEL } from "@/lib/caseModel";
import VerdictBadge from "./VerdictBadge";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta } from "@/lib/grades";

export default function CaseCard({ record, to, tag }) {
  const counts = record.grade_counts || gradeCounts(record.claims);
  return (
    <Link
      to={to}
      className="group flex h-full flex-col rounded-md border border-border/60 bg-card/30 p-5 transition-all hover:border-primary/35 hover:bg-card/60"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="label-xs text-primary/70">{tag || LENS_LABEL[record.lens] || LENS_LABEL.any}</span>
        <span className="label-xs text-muted-foreground/45">
          {record.created_date && !tag ? formatDistanceToNow(new Date(record.created_date), { addSuffix: true }) : ""}
        </span>
      </div>
      <h3 className="mt-3 font-heading text-xl leading-snug transition-colors group-hover:text-primary">{record.query}</h3>
      {record.finding ? (
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground/80">{record.finding}</p>
      ) : null}
      {record.verdict ? (
        <div className="mt-3">
          <VerdictBadge verdict={record.verdict} />
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4">
        {GRADE_ORDER.map((grade) => (
          <span key={grade} className="label-xs" style={{ color: gradeColor(grade) }}>
            {counts[grade] || 0} {gradeMeta(grade).label}
          </span>
        ))}
      </div>
    </Link>
  );
}
