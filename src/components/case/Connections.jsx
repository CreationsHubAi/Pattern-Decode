import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import ConnectionWeb from "./ConnectionWeb";
import GradeBadge from "./GradeBadge";
import DocRef from "./DocRef";
import { ENTITY_TYPES, entityColor, entityLabel } from "@/lib/caseModel";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta, gradeTint } from "@/lib/grades";

// The people, institutions, events and documents in the case, joined by what the sources record.
// Each line carries its own grade, so a documented tie and a guessed one never look alike.
export default function Connections({ record }) {
  const entities = useMemo(() => record.entities || [], [record]);
  const links = useMemo(() => record.links || [], [record]);
  const docs = record.documents || [];
  const [selectedId, setSelectedId] = useState(null);
  const [hidden, setHidden] = useState([]);

  useEffect(() => {
    setSelectedId(null);
    setHidden([]);
  }, [record]);

  const counts = useMemo(() => gradeCounts(links), [links]);
  const visible = useMemo(() => links.filter((link) => !hidden.includes(link.grade)), [links, hidden]);
  const selected = entities.find((entity) => entity.id === selectedId) || null;
  const name = (id) => entities.find((entity) => entity.id === id)?.label || id;
  const types = [...new Set(entities.map((entity) => entity.type))];

  if (entities.length < 2) {
    return <p className="panel p-5 text-muted-foreground">The documents did not name enough people or bodies to draw connections.</p>;
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="label-xs text-muted-foreground">Show links</span>
          {GRADE_ORDER.map((grade) => {
            const off = hidden.includes(grade);
            return (
              <button
                key={grade}
                type="button"
                aria-pressed={!off}
                disabled={!counts[grade]}
                onClick={() => setHidden((list) => (off ? list.filter((g) => g !== grade) : [...list, grade]))}
                className="rounded-sm border px-2.5 py-1 text-[13px] font-bold transition-opacity disabled:opacity-40"
                style={{
                  color: off ? "hsl(var(--muted-foreground))" : gradeColor(grade),
                  background: off ? "transparent" : gradeTint(grade),
                  borderColor: off ? "hsl(var(--input))" : "transparent",
                  textDecoration: off ? "line-through" : "none",
                }}
              >
                {gradeMeta(grade).label} <span className="tabular-nums">{counts[grade]}</span>
              </button>
            );
          })}
        </div>
        <ConnectionWeb nodes={entities} edges={visible} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {types.map((type) => (
            <span key={type} className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: entityColor(type) }} />
              {(ENTITY_TYPES[type] || ENTITY_TYPES.concept).label}
            </span>
          ))}
        </div>
      </div>

      <aside className="panel min-w-0 p-4 sm:p-5">
        {selected ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="label-xs" style={{ color: entityColor(selected.type) }}>{entityLabel(selected.type)}</div>
                <h2 className="mt-0.5 text-xl font-bold leading-tight">{selected.label}</h2>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Close" className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            {selected.description ? <p className="mt-2 text-[14.5px] text-muted-foreground">{selected.description}</p> : null}
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {links
                .filter((link) => link.source === selected.id || link.target === selected.id)
                .map((link, index) => (
                  <li key={index} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedId(link.source === selected.id ? link.target : link.source)}
                        className="text-left text-[14.5px] font-medium leading-snug hover:underline"
                      >
                        {name(link.source)} <span className="font-normal text-muted-foreground">{link.relation}</span> {name(link.target)}
                      </button>
                      <GradeBadge grade={link.grade} />
                    </div>
                    {link.note || link.grade_note ? (
                      <p className="mt-1 text-[13.5px] text-muted-foreground">{[link.note, link.grade_note].filter(Boolean).join(" ")}</p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(link.docs || []).map((id) => (
                        <DocRef key={id} doc={docs.find((doc) => doc.id === id)} />
                      ))}
                    </div>
                  </li>
                ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className="text-lg font-bold">How to read this</h2>
            <ul className="mt-3 grid gap-2.5 text-[14.5px] text-muted-foreground">
              <li><b style={{ color: gradeColor("verified") }}>Solid line:</b> the tie is on record in two or more independent sources.</li>
              <li><b style={{ color: gradeColor("debated") }}>Dashed line:</b> one source records it, or sources disagree.</li>
              <li><b style={{ color: gradeColor("speculation") }}>Dotted line:</b> a guess. A shared symbol, a resemblance or a coincidence of timing is always dotted.</li>
            </ul>
            <p className="mt-4 text-[14.5px]">Select a name to see each of its links and the documents behind them.</p>
          </>
        )}
      </aside>
    </div>
  );
}
