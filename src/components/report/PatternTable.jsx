import React, { useState } from "react";
import { Check, ChevronDown, ExternalLink, X } from "lucide-react";
import { FAMILIES, STATUS, chanceSentence, factValue } from "@/lib/patternReport";

function CheckPill({ label, pass }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 label-xs ${
        pass ? "border-emerald-400/40 text-emerald-400/90" : "border-rose-400/40 text-rose-400/90"
      }`}
    >
      {pass ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {label}
    </span>
  );
}

export function VerdictBadge({ verdict }) {
  const confirmed = verdict === "confirmed";
  return (
    <span
      className={`inline-block rounded px-2 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] ${
        confirmed ? "bg-emerald-400/15 text-emerald-300" : "bg-muted text-muted-foreground"
      }`}
    >
      {confirmed ? "PATTERN CONFIRMED" : "NOT CONFIRMED"}
    </span>
  );
}

function PatternRow({ pattern, factsById, group, stats }) {
  const [open, setOpen] = useState(false);
  const involved = pattern.facts.map((id) => factsById.get(id)).filter(Boolean);

  return (
    <li className="border-b border-border/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full flex-col gap-3 py-4 text-left sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <VerdictBadge verdict={pattern.verdict} />
            <span className="label-xs text-primary/75">
              {FAMILIES[pattern.family]?.label || pattern.family}
              {pattern.target !== null && pattern.target !== undefined ? ` · ${pattern.target}` : ""}
            </span>
          </div>
          <div className="mt-2 text-[14px] leading-snug text-foreground/90">
            {involved.map((fact) => fact.label).join("  →  ")}
          </div>
          <div className="mt-1 font-mono text-[12px] text-muted-foreground">{pattern.working}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <CheckPill label="Facts" pass={pattern.checks.facts} />
          <CheckPill label="Math" pass={pattern.checks.math} />
          <CheckPill label="Chance" pass={pattern.checks.chance} />
          <ChevronDown className={`ml-1 h-4 w-4 text-muted-foreground/60 transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </button>

      {open ? (
        <div className="mb-5 grid gap-5 rounded-md border border-border/60 bg-card/30 p-4 lg:grid-cols-3">
          <div>
            <div className="label-xs text-muted-foreground/60">1 · Facts</div>
            <ul className="mt-2 space-y-3">
              {involved.map((fact) => {
                const status = STATUS[fact.status] || STATUS.unverified;
                return (
                  <li key={fact.id} className="text-[12.5px] leading-relaxed">
                    <div className="text-foreground/90">{fact.label}</div>
                    <div className="font-mono text-[11.5px] text-muted-foreground">{factValue(fact)}</div>
                    <div className={`label-xs mt-1 ${status.className}`}>{status.label}</div>
                    <div className="text-[11.5px] text-muted-foreground/70">{fact.status_reason}</div>
                    {(fact.sources || []).slice(0, 3).map((source) => (
                      <a
                        key={source.url}
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 flex items-center gap-1 truncate text-[11.5px] text-primary/80 hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{source.outlet || source.title || source.url}</span>
                      </a>
                    ))}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <div className="label-xs text-muted-foreground/60">2 · Math</div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/85">{pattern.method}</p>
            <p className="mt-1 font-mono text-[11.5px] leading-relaxed text-muted-foreground">{pattern.working}</p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground/70">
              Computed by the engine, exact to the day. Near misses are never counted.
            </p>
            {pattern.marker_source ? (
              <a
                href={pattern.marker_source}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-primary/80 hover:text-primary"
              >
                <ExternalLink className="h-3 w-3" /> Where this calendar day is documented
              </a>
            ) : null}
          </div>
          <div>
            <div className="label-xs text-muted-foreground/60">3 · Chance</div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/85">{chanceSentence(group, stats)}</p>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function PatternTable({ patterns, facts, groups, stats }) {
  const factsById = new Map((facts || []).map((fact) => [fact.id, fact]));
  const groupsByKey = new Map((groups || []).map((group) => [group.group, group]));
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? patterns : patterns.slice(0, 40);

  if (!patterns.length) {
    return (
      <p className="py-6 text-sm leading-relaxed text-muted-foreground">
        No exact matches for these numbers in the facts found. That is a result too: with these
        dates, names and figures, the numbers you asked about do not come out exactly.
      </p>
    );
  }

  return (
    <div>
      <ul>
        {visible.map((pattern) => (
          <PatternRow
            key={pattern.id}
            pattern={pattern}
            factsById={factsById}
            group={groupsByKey.get(pattern.group)}
            stats={stats}
          />
        ))}
      </ul>
      {patterns.length > visible.length ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-4 label-xs text-primary/80 hover:text-primary"
        >
          Show all {patterns.length} matches
        </button>
      ) : null}
    </div>
  );
}
