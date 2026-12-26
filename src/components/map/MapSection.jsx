import React, { useMemo, useState } from "react";
import { FileText, GitFork, Network, Sparkles, Sun, Upload } from "lucide-react";
import Canvas from "./Canvas";
import Sunburst from "./Sunburst";
import { StandingChip, Tag } from "@/components/Bits";
import { ENTITY, KIND, STANDING, STANDING_ORDER, sourceFrom, toneColor } from "@/lib/standing";
import { treeLayout, webLayout } from "@/lib/layout";
import { useStored } from "@/lib/theme";

const VIEWS = [
  { id: "tree", label: "Evidence tree", icon: GitFork },
  { id: "web", label: "Connection web", icon: Network },
  { id: "sunburst", label: "360° sunburst", icon: Sun },
];

const ring = (state) => (state.selected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : state.hovered ? "shadow-[0_6px_20px_rgba(60,64,67,0.18)]" : "shadow-[0_1px_3px_rgba(60,64,67,0.10)]");

function RootCard({ topic, state }) {
  return (
    <div className={`flex h-full flex-col justify-center rounded-2xl bg-primary px-5 text-primary-foreground ${ring(state)}`}>
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-80">The theory</div>
      <div className="mt-1 line-clamp-3 text-[14px] font-semibold leading-snug">{topic.title}</div>
    </div>
  );
}

function ClaimCard({ claim, state }) {
  const tone = STANDING[claim.standing].tone;
  return (
    <div className={`flex h-full flex-col rounded-xl border bg-card p-3 ${ring(state)}`} style={{ borderColor: `hsl(var(--st-${tone}) / 0.45)`, borderLeftWidth: 4, borderLeftColor: toneColor(tone), background: `linear-gradient(hsl(var(--st-${tone}) / 0.06), hsl(var(--st-${tone}) / 0.06)), hsl(var(--card))` }}>
      <div className="flex items-center justify-between gap-2">
        <Tag>{claim.role === "theory" ? "The theory says" : "The record says"}</Tag>
        <StandingChip standing={claim.standing} />
      </div>
      <p className="mt-2 line-clamp-3 text-[12.5px] font-medium leading-snug">{claim.text}</p>
      <div className="mt-auto text-[11px] text-muted-foreground">
        {(claim.supports || []).length} backing · {(claim.disputes || []).length} disputing
      </div>
    </div>
  );
}

function SourceCard({ doc, state }) {
  const confirmed = (doc.passages || []).some((p) => p.check === "found");
  const Icon = doc.origin === "contributed" ? Upload : FileText;
  return (
    <div className={`flex h-full flex-col rounded-xl border border-border bg-card p-3 ${ring(state)}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{KIND[doc.kind] || "Source"}{doc.date ? ` · ${doc.date}` : ""}</span>
        {confirmed ? <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-st-established" title="Wording confirmed on the page" /> : null}
      </div>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug">{doc.title}</p>
      <div className="mt-auto truncate text-[11px] text-muted-foreground">{sourceFrom(doc)}</div>
    </div>
  );
}

function EntityCard({ entity, state, links }) {
  const meta = ENTITY[entity.type] || ENTITY.concept;
  return (
    <div className={`flex h-full items-center gap-2.5 rounded-xl border bg-card px-3 ${ring(state)}`} style={{ borderColor: `color-mix(in srgb, ${meta.color} 40%, transparent)` }}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: meta.color }}>
        <meta.icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold leading-tight">{entity.label}</span>
        <span className="block truncate text-[11px] text-muted-foreground">{meta.label} · {links} link{links === 1 ? "" : "s"}</span>
      </span>
    </div>
  );
}

// The map of a topic, three ways. Cards can be dragged; where you leave them is remembered in
// this browser only, so nobody else's map moves.
export default function MapSection({ topic, selected, onSelect }) {
  const [view, setView] = useStored("truth_map_view", "tree");
  const [hidden, setHidden] = useState([]);
  const [showLeads, setShowLeads] = useState(true);
  const [moved, setMoved] = useStored(`truth_moved_${topic.id}`, {});

  const shown = useMemo(() => new Set(STANDING_ORDER.filter((key) => !hidden.includes(key))), [hidden]);
  const tree = useMemo(() => treeLayout(topic, shown), [topic, shown]);
  const web = useMemo(() => webLayout(topic, showLeads), [topic, showLeads]);
  const linkCount = useMemo(() => {
    const counts = {};
    for (const edge of web.edges) {
      counts[edge.from] = (counts[edge.from] || 0) + 1;
      counts[edge.to] = (counts[edge.to] || 0) + 1;
    }
    return counts;
  }, [web]);

  const counts = topic.counts || {};
  const toggle = (key) => setHidden((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  const select = (id) => {
    if (!id) return onSelect(null);
    if (id === "root") return onSelect({ type: "topic", id: "root" });
    const node = (view === "web" ? web : tree).nodes.find((n) => n.id === id);
    return onSelect({ type: node.kind, id });
  };
  const move = (id, at) => setMoved((current) => ({ ...current, [view]: { ...(current[view] || {}), [id]: at } }));
  const hasMoved = Object.keys(moved[view] || {}).length > 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="no-print border-b border-border bg-card px-3 py-2.5 sm:px-5">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <div className="flex shrink-0 rounded-full border border-border bg-muted p-0.5">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors ${view === item.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label}
              </button>
            ))}
          </div>
          <span className="mx-1 h-5 w-px shrink-0 bg-border" />
          {view === "web" ? (
            <button type="button" onClick={() => setShowLeads(!showLeads)} className={`pill ${showLeads ? "border-st-lead/30 bg-st-lead/10 text-st-lead hover:bg-st-lead/10" : ""}`} aria-pressed={showLeads}>
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Leads layer
            </button>
          ) : (
            STANDING_ORDER.map((key) => {
              const on = shown.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggle(key)}
                  aria-pressed={on}
                  className="pill"
                  style={on ? { color: toneColor(key), background: `hsl(var(--st-${key}) / 0.10)`, borderColor: `hsl(var(--st-${key}) / 0.3)` } : { opacity: 0.55 }}
                >
                  {STANDING[key].label}
                  <span className="rounded-full px-1.5 text-[11px]" style={{ background: `hsl(var(--st-${key}) / 0.16)` }}>{counts[key] || 0}</span>
                </button>
              );
            })
          )}
          <span className="ml-auto hidden shrink-0 pl-3 text-xs text-muted-foreground lg:block">
            {view === "web"
              ? `${web.nodes.length} items · ${web.edges.length} connections`
              : `Showing ${tree.theoryCount + tree.recordCount} of ${(topic.claims || []).length} claims`}
          </span>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {view === "sunburst" ? (
          <Sunburst topic={topic} shown={shown} selectedId={selected?.id} onSelect={onSelect} />
        ) : view === "web" ? (
          <Canvas
            key="web"
            shape="web"
            nodes={web.nodes}
            edges={web.edges}
            selectedId={selected?.id}
            onSelect={select}
            moved={moved.web}
            onMove={move}
            onReset={hasMoved ? () => setMoved((current) => ({ ...current, web: {} })) : null}
            hint="Hover a card to see what it connects to · Click to open · Drag to rearrange"
            renderNode={(node, state) => <EntityCard entity={node.entity} state={state} links={linkCount[node.id] || 0} />}
          />
        ) : (
          <Canvas
            key="tree"
            shape="tree"
            trace="lineage"
            nodes={tree.nodes}
            edges={tree.edges}
            selectedId={selected?.id}
            onSelect={select}
            moved={moved.tree}
            onMove={move}
            onReset={hasMoved ? () => setMoved((current) => ({ ...current, tree: {} })) : null}
            hint="Hover a card to trace its evidence · Click to open · Drag to rearrange"
            renderNode={(node, state) => (
              node.kind === "root" ? <RootCard topic={topic} state={state} />
                : node.kind === "claim" ? <ClaimCard claim={node.claim} state={state} />
                  : <SourceCard doc={node.doc} state={state} />
            )}
          />
        )}
      </div>
    </div>
  );
}
