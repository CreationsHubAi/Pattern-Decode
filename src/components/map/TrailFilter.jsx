import React from "react";
import { TRAIL_ORDER, trailMeta } from "@/lib/trails";

export default function TrailFilter({ trail, counts, total, onChange }) {
  const options = [
    { value: "all", label: "All trails", count: total },
    ...TRAIL_ORDER.filter((key) => counts?.[key]).map((key) => ({
      value: key,
      label: trailMeta(key).label,
      count: counts[key],
    })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="label-xs mr-1 text-muted-foreground/45">Trail</span>
      {options.map((option) => {
        const active = trail === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-full border px-3 py-1.5 label-xs transition-colors ${
              active
                ? "border-primary/60 bg-primary/10 text-primary"
                : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
            }`}
          >
            {option.label}
            <span className="ml-1.5 text-muted-foreground/50">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}