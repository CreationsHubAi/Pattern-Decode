import React from "react";
import { verdictMeta } from "@/lib/verdict";

export default function VerdictCard({ verdict }) {
  if (!verdict?.statement) return null;
  const meta = verdictMeta(verdict.level);

  return (
    <div className="rounded-md border border-primary/25 bg-primary/[0.04] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-xs text-muted-foreground/60">Conclusion</span>
        <span className={`label-xs ${meta?.className || "text-primary/80"}`}>
          {meta?.label || "Resemblance read"}
        </span>
      </div>

      <p className="mt-3 text-[13.5px] leading-relaxed text-foreground/90">{verdict.statement}</p>

      {meta?.blurb ? (
        <p className="mt-2 font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/45">
          {meta.blurb}
        </p>
      ) : null}

      {verdict.what_would_change_it ? (
        <div className="mt-4 border-t border-primary/15 pt-3">
          <div className="label-xs text-muted-foreground/60">What would move this</div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground/85">
            {verdict.what_would_change_it}
          </p>
        </div>
      ) : null}
    </div>
  );
}