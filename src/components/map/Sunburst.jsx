import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { STANDING, STANDING_ORDER, toneColor } from "@/lib/standing";

const TAU = Math.PI * 2;
const point = (r, a) => [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r];

function arc(r1, r2, a1, a2) {
  const large = a2 - a1 > Math.PI ? 1 : 0;
  const [x1, y1] = point(r2, a1);
  const [x2, y2] = point(r2, a2);
  const [x3, y3] = point(r1, a2);
  const [x4, y4] = point(r1, a1);
  return `M${x1},${y1} A${r2},${r2} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r1},${r1} 0 ${large} 0 ${x4},${y4} Z`;
}

function Label({ r, a1, a2, text, max }) {
  const mid = (a1 + a2) / 2;
  const [x, y] = point(r, mid);
  let deg = (mid * 180) / Math.PI;
  const flip = deg > 90 && deg < 270;
  if (flip) deg += 180;
  const room = Math.floor(((a2 - a1) * r) / 6.4);
  const limit = Math.min(max, room);
  if (limit < 4) return null;
  const shown = text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
  return (
    <text x={x} y={y} transform={`rotate(${deg} ${x} ${y})`} textAnchor="middle" dominantBaseline="middle" fontSize="10.5" fontWeight="600" fill="#fff" pointerEvents="none">
      {shown}
    </text>
  );
}

// The whole topic as rings: the theory in the middle, its claims around it coloured by where
// they stand, and around each claim the sources that back it or dispute it.
export default function Sunburst({ topic, shown, selectedId, onSelect }) {
  const [hover, setHover] = useState(null);
  const [highlight, setHighlight] = useState(null);
  const claims = useMemo(() => (topic.claims || []).filter((c) => shown.has(c.standing)), [topic, shown]);
  const sources = topic.sources || [];
  const step = claims.length ? TAU / claims.length : TAU;
  const pad = 0.012;

  const active = hover || selectedId;

  return (
    <div className="relative flex h-full w-full flex-col items-center bg-background">
      <svg viewBox="-330 -330 660 660" className="min-h-0 w-full flex-1" role="img" aria-label="Sunburst of claims and their sources">
        {claims.map((claim, i) => {
          const a1 = i * step + pad;
          const a2 = (i + 1) * step - pad;
          const color = toneColor(STANDING[claim.standing].tone);
          const dim = (highlight && highlight !== claim.standing) || (active && active !== claim.id && !(claim.supports || []).includes(active) && !(claim.disputes || []).includes(active));
          const docs = [
            ...(claim.supports || []).map((id) => ({ id, stance: "supports" })),
            ...(claim.disputes || []).map((id) => ({ id, stance: "disputes" })),
          ].map((entry) => ({ ...entry, doc: sources.find((d) => d.id === entry.id) })).filter((entry) => entry.doc);
          const inner = docs.length ? (a2 - a1) / docs.length : 0;
          return (
            <motion.g key={claim.id} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: dim ? 0.25 : 1, scale: 1 }} transition={{ delay: i * 0.04, type: "spring", stiffness: 140, damping: 18 }}>
              <path
                d={arc(78, 190, a1, a2)}
                fill={color}
                stroke={claim.id === selectedId ? "hsl(var(--foreground))" : "hsl(var(--background))"}
                strokeWidth={claim.id === selectedId ? 3 : 1.5}
                className="cursor-pointer"
                onPointerEnter={() => setHover(claim.id)}
                onPointerLeave={() => setHover(null)}
                onClick={() => onSelect({ type: "claim", id: claim.id })}
              >
                <title>{claim.text}</title>
              </path>
              <Label r={134} a1={a1} a2={a2} text={claim.text} max={30} />
              {docs.map((entry, j) => {
                const b1 = a1 + j * inner + 0.004;
                const b2 = a1 + (j + 1) * inner - 0.004;
                const stance = entry.stance === "supports" ? "hsl(var(--st-established))" : "hsl(var(--st-rejected))";
                const on = entry.id === selectedId || entry.id === hover;
                return (
                  <g key={entry.id}>
                    <path
                      d={arc(196, on ? 300 : 286, b1, b2)}
                      fill={stance}
                      fillOpacity={on ? 0.95 : 0.6}
                      stroke="hsl(var(--background))"
                      strokeWidth={1.2}
                      className="cursor-pointer transition-all"
                      onPointerEnter={() => setHover(entry.id)}
                      onPointerLeave={() => setHover(null)}
                      onClick={() => onSelect({ type: "source", id: entry.id })}
                    >
                      <title>{`${entry.stance === "supports" ? "Backs" : "Disputes"}: ${entry.doc.title}`}</title>
                    </path>
                    <Label r={241} a1={b1} a2={b2} text={entry.doc.title} max={16} />
                  </g>
                );
              })}
            </motion.g>
          );
        })}
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 160, damping: 16 }}>
          <circle r={70} fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth={4} />
          <text textAnchor="middle" fontSize="11" fontWeight="700" fill="hsl(var(--primary-foreground))" letterSpacing="1.5" y={-12}>THE THEORY</text>
          <text textAnchor="middle" fontSize="20" fontWeight="700" fill="hsl(var(--primary-foreground))" y={14}>{claims.length} claims</text>
        </motion.g>
      </svg>
      <div className="no-scrollbar mb-3 flex max-w-full items-center gap-2 overflow-x-auto rounded-full border border-border bg-card px-3 py-1.5 shadow-sm">
        <span className="eyebrow shrink-0">Highlight</span>
        {STANDING_ORDER.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setHighlight(highlight === key ? null : key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${highlight === key ? "bg-muted" : "hover:bg-muted"}`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: toneColor(STANDING[key].tone) }} /> {STANDING[key].label}
          </button>
        ))}
        <span className="mx-1 h-4 w-px shrink-0 bg-border" />
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-st-established/60" /> backs</span>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-st-rejected/60" /> disputes</span>
      </div>
    </div>
  );
}
