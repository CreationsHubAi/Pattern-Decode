import React from "react";
import { gradeColor, gradeMeta } from "@/lib/grades";

export default function GradeBadge({ grade, label, className = "" }) {
  const color = gradeColor(grade);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 label-xs ${className}`}
      style={{ color, borderColor: `hsl(var(${gradeMeta(grade).token}) / 0.45)`, background: `hsl(var(${gradeMeta(grade).token}) / 0.08)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label || gradeMeta(grade).label}
    </span>
  );
}
