import React from "react";
import { MEDIA_ORDER, mediaLabel } from "@/lib/mediaTypes";

export default function MediaFilter({ media, counts, total, onChange }) {
  const options = [
    { key: "all", label: "All findings", count: total },
    ...MEDIA_ORDER.filter((key) => counts?.[key]).map((key) => ({
      key,
      label: mediaLabel(key),
      count: counts[key],
    })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((option) => {
        const active = media === option.key;
        return (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            className={`rounded-sm border px-2.5 py-1.5 label-xs transition-colors ${
              active
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground/70 hover:border-primary/30 hover:text-foreground"
            }`}
          >
            {option.label}
            <span className="ml-1.5 text-[10px] opacity-60">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}