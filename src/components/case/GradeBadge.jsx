import React from "react";
import { gradeColor, gradeMeta, gradeTint } from "@/lib/grades";

export default function GradeBadge({ grade, label, className = "" }) {
  return (
    <span
      className={`inline-block shrink-0 whitespace-nowrap rounded-sm px-2 py-0.5 text-[12.5px] font-bold ${className}`}
      style={{ color: gradeColor(grade), background: gradeTint(grade) }}
    >
      {label || gradeMeta(grade).label}
    </span>
  );
}
