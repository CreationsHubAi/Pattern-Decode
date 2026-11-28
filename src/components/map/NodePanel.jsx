import React from "react";
import { X } from "lucide-react";
import { nodeColor, nodeTypeLabel } from "@/lib/nodeTypes";
import { mediaLabel, nodeMedia } from "@/lib/mediaTypes";
import { edgeTrail, trailColor, trailMeta } from "@/lib/trails";
import NodeMedia from "./NodeMedia";

export default function NodePanel({ node, nodes, edges, onSelect, onClose }) {
  if (!node) return null;
  const color = nodeColor(node.type);

  const connections = (edges || [])
    .filter((edge) => edge.source === node.id || edge.target === node.id)
    .map((edge) => {
      const otherId = edge.source === node.id ? edge.target : edge.source;
      return {
        edge,
        other: (nodes || []).find((item) => item.id === otherId),
        outgoing: edge.source === node.id,
        trail: edgeTrail(edge),
      };
    })
    .filter((item) => item.other)
    .sort((a, b) => (b.edge.confidence || 0) - (a.edge.confidence || 0));

  return (
    <div className="rounded-md border border-border/70 bg-card/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          <span className="label-xs" style={{ color }}>
            {nodeTypeLabel(node.type)}
          </span>
          <span className="label-xs text-muted-foreground/50">{mediaLabel(nodeMedia(node))}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <h3 className="mt-3 font-heading text-2xl leading-tight">{node.label}</h3>

      {node.artifact ? (
        <p className="mt-2 font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/60">
          {node.artifact}
        </p>
      ) : null}

      <NodeMedia node={node} />

      {node.significance ? (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{node.significance}</p>
      ) : null}

      {node.visual_features ? (
        <div className="mt-5">
          <div className="label-xs text-muted-foreground/60">Observable features</div>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">{node.visual_features}</p>
        </div>
      ) : null}

      {node.lineage ? (
        <div className="mt-5">
          <div className="label-xs" style={{ color: trailColor("genealogy") }}>
            Documented lineage
          </div>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">{node.lineage}</p>
        </div>
      ) : null}

      {node.evidence ? (
        <div className="mt-5 border-l pl-4" style={{ borderColor: `${color}66` }}>
          <div className="label-xs text-muted-foreground/60">Observed</div>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">{node.evidence}</p>
          {node.source ? (
            node.source_url ? (
              <a
                href={node.source_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block font-mono text-[11px] leading-relaxed text-muted-foreground/70 underline decoration-border/70 underline-offset-4 transition-colors hover:text-foreground"
              >
                {node.source}
              </a>
            ) : (
              <div className="mt-2 font-mono text-[11px] text-muted-foreground/70">{node.source}</div>
            )
          ) : null}
        </div>
      ) : null}

      <div className="mt-6">
        <div className="label-xs text-muted-foreground/60">
          Links · {connections.length}
        </div>
        <div className="mt-3 space-y-1">
          {connections.map((item) => (
            <button
              key={`${item.edge.source}-${item.edge.target}-${item.edge.relation}`}
              type="button"
              onClick={() => onSelect(item.other.id)}
              className="group flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left transition-colors hover:bg-accent/60"
            >
              <div className="min-w-0">
                <div className="truncate text-sm text-foreground/90">{item.other.label}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5">
                  <span className="label-xs" style={{ color: trailColor(item.trail) }}>
                    {trailMeta(item.trail).short}
                  </span>
                  <span className="label-xs text-muted-foreground/60">· {item.edge.relation}</span>
                </div>
                {item.edge.shared_features ? (
                  <div className="mt-1 text-[11px] leading-snug text-muted-foreground/70">
                    <span className="text-primary/60">shared · </span>
                    {item.edge.shared_features}
                  </div>
                ) : null}
                {item.edge.differing_features ? (
                  <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground/45">
                    <span className="text-muted-foreground/60">differs · </span>
                    {item.edge.differing_features}
                  </div>
                ) : null}
                {item.edge.citation ? (
                  item.edge.citation_url ? (
                    <a
                      href={item.edge.citation_url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(event) => event.stopPropagation()}
                      className="mt-1 block font-mono text-[10.5px] leading-snug text-muted-foreground/55 underline decoration-border/70 underline-offset-4 transition-colors hover:text-foreground"
                    >
                      {item.edge.citation}
                    </a>
                  ) : (
                    <div className="mt-1 font-mono text-[10.5px] leading-snug text-muted-foreground/55">
                      {item.edge.citation}
                    </div>
                  )
                ) : null}
              </div>
              <span className="font-mono text-[10px] text-muted-foreground/50">
                {Math.round((item.edge.confidence || 0) * 100)}%
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}