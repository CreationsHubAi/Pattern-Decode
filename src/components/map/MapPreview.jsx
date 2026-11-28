import React, { useMemo } from "react";
import useMapLayout from "@/hooks/useMapLayout";
import { nodeColor } from "@/lib/nodeTypes";
import { edgeTrail, trailColor } from "@/lib/trails";

const DASH = { genealogy: undefined, resemblance: "6 4", context: "1.5 5" };

// A still, non-interactive picture of a reading's map, for the home screen. It uses the same
// layout and trail styling as the full map so the preview is what the reading looks like.
export default function MapPreview({ nodes, edges, className = "" }) {
  const { positions, width, height } = useMapLayout(nodes, edges);

  const degree = useMemo(() => {
    const tally = {};
    (edges || []).forEach((edge) => {
      tally[edge.source] = (tally[edge.source] || 0) + 1;
      tally[edge.target] = (tally[edge.target] || 0) + 1;
    });
    return tally;
  }, [edges]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
      {(edges || []).map((edge, index) => {
        const from = positions[edge.source];
        const to = positions[edge.target];
        if (!from || !to) return null;
        const trail = edgeTrail(edge);
        const cx = (from.x + to.x) / 2 + (to.y - from.y) * 0.14;
        const cy = (from.y + to.y) / 2 - (to.x - from.x) * 0.14;
        return (
          <path
            key={`${edge.source}-${edge.target}-${index}`}
            d={`M${from.x},${from.y} Q${cx},${cy} ${to.x},${to.y}`}
            fill="none"
            stroke={trailColor(trail)}
            strokeWidth={1.1}
            strokeOpacity={0.45}
            strokeDasharray={DASH[trail]}
            strokeLinecap="round"
          />
        );
      })}
      {(nodes || []).map((node) => {
        const point = positions[node.id];
        if (!point) return null;
        const radius = 7 + Math.min(degree[node.id] || 0, 7) * 1.7;
        const color = nodeColor(node.type);
        return (
          <g key={node.id} transform={`translate(${point.x} ${point.y})`}>
            <circle r={radius} fill="hsl(var(--card))" stroke={color} strokeWidth={1.3} strokeOpacity={0.85} />
            <circle r={Math.max(2.2, radius * 0.3)} fill={color} opacity={0.9} />
          </g>
        );
      })}
    </svg>
  );
}
