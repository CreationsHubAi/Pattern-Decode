import React from "react";
import { verdictMeta } from "@/lib/grades";

// The verdict on the theory as a whole. Cases saved before verdicts existed show nothing.
export default function VerdictBadge({ verdict, className = "" }) {
  const meta = verdictMeta(verdict);
  if (!meta) return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 label-xs ${className}`}
      style={{
        color: `hsl(var(${meta.token}))`,
        borderColor: `hsl(var(${meta.token}) / 0.45)`,
        background: `hsl(var(${meta.token}) / 0.08)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `hsl(var(${meta.token}))` }} />
      {meta.label}
    </span>
  );
}
