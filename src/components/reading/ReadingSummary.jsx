import React, { useMemo } from "react";
import { NODE_TYPES, nodeColor } from "@/lib/nodeTypes";
import MapLegend from "@/components/map/MapLegend";
import VerdictCard from "@/components/reading/VerdictCard";
import { TRAIL_ORDER, citedLineage, edgeTrail, trailColor, trailMeta } from "@/lib/trails";

const CONFIDENCE_COPY = {
  strong: "Coherent pattern",
  moderate: "Partial pattern",
  speculative: "Faint signal",
};

export default function ReadingSummary({ reading, nodes, edges, onSelect, showVerdict = true }) {
  const counts = useMemo(() => {
    const tally = {};
    (nodes || []).forEach((node) => {
      tally[node.type] = (tally[node.type] || 0) + 1;
    });
    return tally;
  }, [nodes]);

  const trails = useMemo(() => {
    const tally = {};
    (edges || []).forEach((edge) => {
      const key = edgeTrail(edge);
      tally[key] = (tally[key] || 0) + 1;
    });
    return tally;
  }, [edges]);

  const lineage = useMemo(() => citedLineage(edges), [edges]);

  const labelOf = (id) => (nodes || []).find((node) => node.id === id)?.label || id;

  const hubs = useMemo(() => {
    const deg = {};
    (edges || []).forEach((edge) => {
      deg[edge.source] = (deg[edge.source] || 0) + 1;
      deg[edge.target] = (deg[edge.target] || 0) + 1;
    });
    return [...(nodes || [])]
      .map((node) => ({ ...node, degree: deg[node.id] || 0 }))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 5);
  }, [nodes, edges]);

  return (
    <div className="space-y-6">
      {showVerdict ? <VerdictCard verdict={reading.verdict} /> : null}

      <div className="rounded-md border border-border/60 bg-card/40 p-5">
        <div className="flex items-center justify-between">
          <span className="label-xs text-muted-foreground/55">The reading</span>
          <span className="label-xs text-primary/70">
            {CONFIDENCE_COPY[reading.confidence] || "Partial pattern"}
          </span>
        </div>
        {reading.thesis ? (
          <p className="mt-3 font-heading text-xl leading-snug text-foreground">{reading.thesis}</p>
        ) : null}
        {reading.summary ? (
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground/85">{reading.summary}</p>
        ) : null}
        <div className="mt-5 border-t border-border/60 pt-4">
          <MapLegend counts={counts} />
        </div>
        <div className="mt-4 border-t border-border/60 pt-4">
          <div className="label-xs text-muted-foreground/55">Two trails</div>
          <div className="mt-2 space-y-2">
            {TRAIL_ORDER.filter((key) => trails[key]).map((key) => (
              <div key={key} className="flex items-start gap-2">
                <span
                  className="mt-[5px] h-1 w-4 shrink-0 rounded-full"
                  style={{ background: trailColor(key) }}
                />
                <div className="min-w-0">
                  <span className="label-xs" style={{ color: trailColor(key) }}>
                    {trailMeta(key).label} · {trails[key]}
                  </span>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground/55">
                    {trailMeta(key).blurb}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-md border border-border/60 bg-card/30 p-5">
        <div className="label-xs text-muted-foreground/55">Hubs of the pattern</div>
        <div className="mt-3 space-y-0.5">
          {hubs.map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelect(node.id)}
              className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left transition-colors hover:bg-accent/60"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: nodeColor(node.type) }}
                />
                <span className="truncate text-[13px] text-foreground/90">{node.label}</span>
              </span>
              <span className="font-mono text-[10px] text-muted-foreground/45">
                {NODE_TYPES[node.type]?.label} · {node.degree}
              </span>
            </button>
          ))}
        </div>
      </div>

      {lineage.length ? (
        <div className="rounded-md border border-border/60 bg-card/30 p-5">
          <div className="label-xs text-muted-foreground/55">Documented lineage</div>
          <ul className="mt-3 space-y-3">
            {lineage.map((edge, index) => (
              <li key={`${edge.source}-${edge.target}-${index}`}>
                <div className="text-[12.5px] leading-snug text-foreground/85">
                  <button
                    type="button"
                    onClick={() => onSelect(edge.source)}
                    className="text-left underline decoration-border/60 underline-offset-4 transition-colors hover:decoration-primary/60"
                  >
                    {labelOf(edge.source)}
                  </button>
                  <span className="text-muted-foreground/70"> {edge.relation} </span>
                  <button
                    type="button"
                    onClick={() => onSelect(edge.target)}
                    className="text-left underline decoration-border/60 underline-offset-4 transition-colors hover:decoration-primary/60"
                  >
                    {labelOf(edge.target)}
                  </button>
                </div>
                {edge.citation ? (
                  edge.citation_url ? (
                    <a
                      href={edge.citation_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block font-mono text-[10.5px] leading-snug text-muted-foreground/55 underline decoration-border/70 underline-offset-4 transition-colors hover:text-foreground"
                    >
                      {edge.citation}
                    </a>
                  ) : (
                    <div className="mt-1 font-mono text-[10.5px] leading-snug text-muted-foreground/55">
                      {edge.citation}
                    </div>
                  )
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {reading.sources?.length ? (
        <div className="rounded-md border border-border/60 bg-card/30 p-5">
          <div className="label-xs text-muted-foreground/55">Traced sources</div>
          <ul className="mt-3 space-y-2">
            {reading.sources.map((source, index) => (
              <li key={`${source.title}-${index}`}>
                <a
                  href={source.url || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-[12.5px] leading-snug text-muted-foreground/80 underline decoration-border/70 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/60"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="px-1 font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/40">
        Readings are interpretive analysis of public material. Resemblance in imagery is a
        pattern of culture, not evidence of intent, membership or conspiracy.
      </p>
    </div>
  );
}