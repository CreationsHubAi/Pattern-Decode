import React from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import GradeBadge from "./GradeBadge";
import { LENS_LABEL } from "@/lib/caseModel";
import { GRADE_ORDER, gradeCounts, gradeMeta } from "@/lib/grades";

// One saved case as a row: title, finding, and how its claims split across the grades.
export default function CaseCard({ record, to, tag }) {
  const counts = record.grade_counts || gradeCounts(record.claims);
  return (
    <Link to={to} className="block px-4 py-4 transition-colors hover:bg-secondary sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-bold leading-snug">{record.query}</h3>
        <span className="text-[13.5px] text-muted-foreground">
          {[
            tag || LENS_LABEL[record.lens] || LENS_LABEL.any,
            record.created_date && !tag ? formatDistanceToNow(new Date(record.created_date), { addSuffix: true }) : null,
          ].filter(Boolean).join(" · ")}
        </span>
      </div>
      {record.finding ? <p className="mt-1 line-clamp-2 max-w-[90ch] text-[14.5px] text-muted-foreground">{record.finding}</p> : null}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {GRADE_ORDER.map((grade) => (
          <GradeBadge key={grade} grade={grade} label={`${counts[grade] || 0} ${gradeMeta(grade).label}`} />
        ))}
      </div>
    </Link>
  );
}
