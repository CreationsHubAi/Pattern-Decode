import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import ConnectionWeb from "./ConnectionWeb";
import GradeBadge from "./GradeBadge";
import DocRef from "./DocRef";
import { ENTITY_TYPES, entityColor, entityLabel } from "@/lib/caseModel";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta } from "@/lib/grades";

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
    return <p className="text-sm text-muted-foreground">The documents did not name enough people or bodies to draw connections.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="label-xs mr-1 text-muted-foreground/50">Show links</span>
          {GRADE_ORDER.map((grade) => {
            const off = hidden.includes(grade);
            return (
              <button
                key={grade}
                type="button"
                aria-pressed={!off}
                disabled={!counts[grade]}
                onClick={() => setHidden((list) => (off ? list.filter((g) => g !== grade) : [...list, grade]))}
                className="rounded-full border px-3 py-1.5 label-xs transition-opacity disabled:opacity-30"
                style={{
                  color: gradeColor(grade),
                  borderColor: `hsl(var(${gradeMeta(grade).token}) / 0.4)`,
                  opacity: off ? 0.4 : 1,
                  textDecoration: off ? "line-through" : "none",
                }}
              >
                {gradeMeta(grade).label} · {counts[grade]}
              </button>
            );
          })}
        </div>
        <ConnectionWeb nodes={entities} edges={visible} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {types.map((type) => (
            <span key={type} className="inline-flex items-center gap-1.5 label-xs text-muted-foreground/70">
              <span className="h-2 w-2 rounded-full" style={{ background: entityColor(type) }} />
              {(ENTITY_TYPES[type] || ENTITY_TYPES.concept).label}
            </span>
          ))}
        </div>
      </div>

      <aside className="min-w-0">
        {selected ? (
          <div className="rounded-md border border-border/60 bg-card/40 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="label-xs" style={{ color: entityColor(selected.type) }}>{entityLabel(selected.type)}</div>
                <h3 className="mt-1.5 font-heading text-2xl leading-tight">{selected.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close"
                className="rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {selected.description ? (
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">{selected.description}</p>
            ) : null}
            <ul className="mt-4 space-y-3">
              {links
                .filter((link) => link.source === selected.id || link.target === selected.id)
                .map((link, index) => (
                  <li key={index} className="border-t border-border/50 pt-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedId(link.source === selected.id ? link.target : link.source)}
                        className="text-left text-[13.5px] leading-snug hover:text-primary"
                      >
                        {name(link.source)} <span className="text-muted-foreground">{link.relation}</span> {name(link.target)}
                      </button>
                      <GradeBadge grade={link.grade} />
                    </div>
                    {link.note || link.grade_note ? (
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground/75">
                        {[link.note, link.grade_note].filter(Boolean).join(" ")}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(link.docs || []).map((id) => (
                        <DocRef key={id} doc={docs.find((doc) => doc.id === id)} />
                      ))}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-md border border-border/60 p-5">
            <div className="label-xs text-muted-foreground/55">How to read this</div>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
              <li><span style={{ color: gradeColor("verified") }}>Solid line:</span> the tie is on record in two or more independent sources.</li>
              <li><span style={{ color: gradeColor("debated") }}>Dashed line:</span> one source records it, or sources disagree.</li>
              <li><span style={{ color: gradeColor("speculation") }}>Dotted line:</span> a guess. A shared symbol, a resemblance or a coincidence of timing is always dotted.</li>
            </ul>
            <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground/70">
              Select a name to see each of its links and the documents behind them.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
