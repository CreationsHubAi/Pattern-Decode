import React from "react";
import { edgeWeight } from "@/lib/nodeTypes";
import { edgeTrail, trailColor } from "@/lib/trails";

const DASH = {
  genealogy: undefined,
  resemblance: "6 4",
  context: "1.5 5",
};

export default function MapEdge({ edge, from, to, active, dimmed }) {
  const weight = edgeWeight(edge.confidence);
  const trail = edgeTrail(edge);
  const ctrlX = (from.x + to.x) / 2 + (to.y - from.y) * 0.14;
  const ctrlY = (from.y + to.y) / 2 - (to.x - from.x) * 0.14;
  const path = `M${from.x},${from.y} Q${ctrlX},${ctrlY} ${to.x},${to.y}`;
  const labelX = 0.25 * from.x + 0.5 * ctrlX + 0.25 * to.x;
  const labelY = 0.25 * from.y + 0.5 * ctrlY + 0.25 * to.y;

  return (
    <g style={{ opacity: dimmed ? 0.07 : active ? 0.95 : 0.34, transition: "opacity 240ms ease" }}>
      <path
        d={path}
        fill="none"
        stroke={trailColor(trail)}
        strokeWidth={active ? 1.8 : 0.7 + weight * 1.1}
        strokeOpacity={0.45 + weight * 0.5}
        strokeDasharray={DASH[trail]}
        strokeLinecap="round"
      />
      {active ? (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 9.5,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            fill: "hsl(var(--foreground))",
            paintOrder: "stroke",
            stroke: "hsl(var(--background))",
            strokeWidth: 4,
            strokeLinejoin: "round",
          }}
        >
          {String(edge.relation || "").slice(0, 34)}
        </text>
      ) : null}
    </g>
  );
}