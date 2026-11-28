import React from "react";
import { formatDistanceToNow } from "date-fns";
import { DOMAIN_LABEL } from "@/lib/domains";
import { verdictMeta } from "@/lib/verdict";

export default function ReadingCard({ reading, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(reading.id)}
      className="group flex h-full flex-col rounded-md border border-border/60 bg-card/30 p-5 text-left transition-all hover:border-primary/35 hover:bg-card/60"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="label-xs text-muted-foreground/60">
          {DOMAIN_LABEL[reading.domain] || "All media"}
        </span>
        <span className="label-xs text-primary/60">{reading.node_count || 0} nodes</span>
      </div>
      <h3 className="mt-3 font-heading text-xl leading-snug text-foreground transition-colors group-hover:text-primary">
        {reading.query}
      </h3>
      {reading.thesis ? (
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground/80">
          {reading.thesis}
        </p>
      ) : null}
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="label-xs text-muted-foreground/40">
          {reading.created_date
            ? formatDistanceToNow(new Date(reading.created_date), { addSuffix: true })
            : ""}
        </span>
        {verdictMeta(reading.verdict?.level) ? (
          <span className={`label-xs ${verdictMeta(reading.verdict.level).className}`}>
            {verdictMeta(reading.verdict.level).label}
          </span>
        ) : null}
      </div>
    </button>
  );
}