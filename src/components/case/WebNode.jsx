import React from "react";
import { entityColor } from "@/lib/caseModel";

const MAX_LABEL = 24;

function shortLabel(label) {
  const text = String(label || "");
  return text.length > MAX_LABEL ? `${text.slice(0, MAX_LABEL - 1)}…` : text;
}

export default function WebNode({
  node,
  x,
  y,
  radius,
  selected,
  dimmed,
  onPointerDown,
  onSelect,
  onHover,
}) {
  const color = entityColor(node.type);

  return (
    <g
      transform={`translate(${x} ${y})`}
      className="cursor-grab active:cursor-grabbing"
      style={{ opacity: dimmed ? 0.2 : 1, transition: "opacity 240ms ease" }}
      onPointerDown={(event) => onPointerDown(node.id, event)}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(node.id);
      }}
      onPointerEnter={() => onHover(node.id)}
      onPointerLeave={() => onHover(null)}
    >
      {selected ? <circle r={radius + 11} fill={color} opacity={0.13} /> : null}
      <circle
        r={radius}
        fill="hsl(var(--card))"
        stroke={color}
        strokeOpacity={selected ? 1 : 0.85}
        strokeWidth={selected ? 2.4 : 1.3}
      />
      <circle r={Math.max(2.2, radius * 0.3)} fill={color} opacity={0.9} />
      <text
        y={radius + 15}
        textAnchor="middle"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10.5,
          letterSpacing: "0.05em",
          fill: "hsl(var(--foreground))",
          opacity: selected || !dimmed ? 0.82 : 0.3,
          paintOrder: "stroke",
          stroke: "hsl(var(--background))",
          strokeWidth: 3,
          strokeLinejoin: "round",
        }}
      >
        {shortLabel(node.label)}
      </text>
    </g>
  );
}