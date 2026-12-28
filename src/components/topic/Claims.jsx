import React, { useState } from "react";
import { motion } from "framer-motion";
import { Compass, FileText, HelpCircle, Lightbulb, Scale, SearchX, Sparkles } from "lucide-react";
import { PageTitle, StandingChip, Tag } from "@/components/Bits";
import { STANDING, STANDING_ORDER, byId, sourceFrom, toneColor } from "@/lib/standing";

function ClaimCard({ claim, onSelect, index }) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect({ type: "claim", id: claim.id })}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ delay: Math.min(index, 6) * 0.04 }}
      className="block w-full rounded-2xl border p-4 text-left transition-shadow hover:shadow-[0_4px_16px_rgba(60,64,67,0.12)]"
      style={{ borderColor: `hsl(var(--st-${claim.standing}) / 0.3)`, background: `linear-gradient(hsl(var(--st-${claim.standing}) / 0.05), hsl(var(--st-${claim.standing}) / 0.05)), hsl(var(--card))` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] font-semibold leading-snug">{claim.text}</p>
        <StandingChip standing={claim.standing} />
      </div>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{claim.note}</p>
      {claim.would_settle ? <p className="mt-2 text-[13px] leading-relaxed"><span className="font-medium text-primary">What would settle it:</span> {claim.would_settle}</p> : null}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Tag>{(claim.supports || []).length} backing</Tag>
        <Tag>{(claim.disputes || []).length} disputing</Tag>
        {claim.inferred ? <Tag>An inference</Tag> : null}
      </div>
    </motion.button>
  );
}

export const CASE_KIND = {
  fact: { label: "On the record", icon: FileText, tone: "established" },
  reasoning: { label: "Reasoning", icon: Lightbulb, tone: "lead" },
  gap: { label: "Unexplained", icon: SearchX, tone: "conflicted" },
};

// The steps of an argument, each marked as a recorded fact, a step of reasoning or a gap.
export function CasePoints({ topic, points, onSelect }) {
  return (
    <ol className="space-y-2">
      {(points || []).map((point, index) => {
        const kind = CASE_KIND[point.kind] || CASE_KIND.reasoning;
        return (
          <li key={index} className="flex gap-3 rounded-xl border border-border bg-card p-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full" style={{ color: toneColor(kind.tone), background: `hsl(var(--st-${kind.tone}) / 0.12)` }}>
              <kind.icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: toneColor(kind.tone) }}>{kind.label}</div>
              <p className="mt-0.5 text-[13.5px] leading-relaxed">{point.text}</p>
              {(point.docs || []).length ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {point.docs.map((id) => {
                    const doc = byId(topic.sources, id);
                    return doc ? (
                      <button key={id} type="button" onClick={(event) => { event.stopPropagation(); onSelect({ type: "source", id }); }} className="inline-flex max-w-full items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary">
                        <FileText className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{sourceFrom(doc)}{doc.date ? `, ${doc.date}` : ""}</span>
                      </button>
                    ) : null;
                  })}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function CaseCard({ topic, claim, onSelect, index }) {
  const against = (claim.disputes || []).length;
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ delay: Math.min(index, 6) * 0.05 }}
      className="panel overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/40 px-5 py-4">
        <h3 className="text-[16px] font-semibold leading-snug">{claim.text}</h3>
        <StandingChip standing={claim.standing} />
      </div>
      <div className="p-5">
        {claim.case_for.argument ? <p className="text-[15px] leading-[1.7]">{claim.case_for.argument}</p> : null}
        {(claim.case_for.points || []).length ? (
          <div className="mt-4">
            <div className="eyebrow mb-2">The reasoning, step by step</div>
            <CasePoints topic={topic} points={claim.case_for.points} onSelect={onSelect} />
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[13px]">
          <span className="text-muted-foreground">{against ? `${against} source${against === 1 ? "" : "s"} cut against this.` : "No source found so far cuts against this."}{claim.would_settle ? ` What would settle it: ${claim.would_settle}` : ""}</span>
          <button type="button" onClick={() => onSelect({ type: "claim", id: claim.id })} className="font-medium text-primary hover:underline">See all the evidence</button>
        </div>
      </div>
    </motion.article>
  );
}

function Side({ topic, side, onSelect }) {
  const doc = byId(topic.sources, side.doc);
  return (
    <button type="button" onClick={() => onSelect({ type: "source", id: side.doc })} className="rounded-xl border border-border bg-muted/40 p-3.5 text-left hover:border-primary/40">
      <p className="text-[13.5px] leading-relaxed">“{side.quote}”</p>
      <p className="mt-2 text-xs text-muted-foreground">{doc?.title}{doc ? ` · ${sourceFrom(doc)}` : ""}</p>
    </button>
  );
}

// Every claim and where it stands today. There is no verdict on the theory as a whole: a
// standing moves whenever a source is added.
export default function Claims({ topic, onSelect }) {
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("standing");
  const argued = (topic.claims || []).filter((c) => c.case_for);
  const counts = topic.counts || {};
  const claims = (topic.claims || []).filter((c) => filter === "all" || c.standing === filter);
  const theory = claims.filter((c) => c.role === "theory");
  const record = claims.filter((c) => c.role !== "theory");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle icon={Scale} title="Claims and where they stand">
        The theory is split into the separate claims it makes, next to the claims of the established account. Each one stands
        where its sources put it today, and moves when a new source is added. Nothing here is a final verdict.
      </PageTitle>

      {argued.length ? (
        <div className="mt-5 inline-flex rounded-full border border-border bg-muted p-1" role="tablist" aria-label="How to read the claims">
          {[["standing", "Where they stand", Scale], ["case", "The case for the theory", Sparkles]].map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={`flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors ${view === id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      ) : null}

      {view === "case" ? (
        <section className="mt-6">
          <p className="rounded-xl border border-st-lead/30 bg-st-lead/10 px-4 py-3 text-[13.5px] leading-relaxed">
            <span className="font-semibold text-st-lead">Thinking it through.</span> This is each claim argued at its strongest: what is on the record, the reasoning that connects it, and what the official account leaves unexplained. Every step is marked as one of those three. It is an argument to test, so it does not change where a claim stands, and the evidence against is one click away.
          </p>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {argued.map((claim, index) => <CaseCard key={claim.id} topic={topic} claim={claim} onSelect={onSelect} index={index} />)}
          </div>
        </section>
      ) : null}

      {view === "standing" ? <>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STANDING_ORDER.map((key, index) => {
          const meta = STANDING[key];
          return (
            <motion.button
              key={key}
              type="button"
              onClick={() => setFilter(filter === key ? "all" : key)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-2xl border p-4 text-left transition-shadow ${filter === key ? "shadow-[0_0_0_2px_currentColor]" : ""}`}
              style={{ color: toneColor(key), borderColor: `hsl(var(--st-${key}) / 0.3)`, background: `hsl(var(--st-${key}) / 0.10)` }}
              aria-pressed={filter === key}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-semibold"><meta.icon className="h-4 w-4" aria-hidden="true" /> {meta.label}</div>
              <div className="mt-1.5 text-3xl font-semibold">{counts[key] || 0}</div>
              <div className="mt-1 text-xs leading-snug text-foreground/70">{meta.short}</div>
            </motion.button>
          );
        })}
      </div>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        <button type="button" onClick={() => setFilter("all")} className={`pill ${filter === "all" ? "pill-on" : ""}`}>All</button>
        {STANDING_ORDER.map((key) => (
          <button key={key} type="button" onClick={() => setFilter(key)} className={`pill ${filter === key ? "pill-on" : ""}`}>{STANDING[key].label}</button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section>
          <h3 className="eyebrow mb-3">What the theory says ({theory.length})</h3>
          <div className="space-y-3">{theory.map((claim, index) => <ClaimCard key={claim.id} claim={claim} onSelect={onSelect} index={index} />)}</div>
          {!theory.length ? <p className="text-sm text-muted-foreground">None with this standing.</p> : null}
        </section>
        <section>
          <h3 className="eyebrow mb-3">What the record says ({record.length})</h3>
          <div className="space-y-3">{record.map((claim, index) => <ClaimCard key={claim.id} claim={claim} onSelect={onSelect} index={index} />)}</div>
          {!record.length ? <p className="text-sm text-muted-foreground">None with this standing.</p> : null}
        </section>
      </div>

      {(topic.comparisons || []).length ? (
        <section className="mt-12">
          <h3 className="text-lg font-semibold">Side by side</h3>
          <p className="mt-1 text-sm text-muted-foreground">Where two sources say different things about the same fact. Both versions stay visible.</p>
          <div className="mt-4 space-y-4">
            {topic.comparisons.map((item) => (
              <div key={item.id} className="panel overflow-hidden">
                <div className="border-b border-border bg-muted/40 px-5 py-3 text-[15px] font-semibold">{item.title}</div>
                <div className="p-5">
                  <div className="grid gap-3 md:grid-cols-2">
                    <Side topic={topic} side={item.a} onSelect={onSelect} />
                    <Side topic={topic} side={item.b} onSelect={onSelect} />
                  </div>
                  <p className="mt-4 text-[13.5px] leading-relaxed"><span className="font-semibold">What differs:</span> {item.conflict}</p>
                  {item.ordinary_explanation ? <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">The ordinary explanation:</span> {item.ordinary_explanation}</p> : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {(topic.open_questions || []).length ? (
          <section className="panel p-5">
            <h3 className="flex items-center gap-2 text-base font-semibold"><HelpCircle className="h-5 w-5 text-st-lead" aria-hidden="true" /> Still unanswered</h3>
            <ul className="mt-3 space-y-2.5">
              {topic.open_questions.map((question, index) => <li key={index} className="flex gap-2.5 text-[13.5px] leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-st-lead" />{question}</li>)}
            </ul>
          </section>
        ) : null}
        {(topic.leads || []).length ? (
          <section className="panel p-5">
            <h3 className="flex items-center gap-2 text-base font-semibold"><Compass className="h-5 w-5 text-primary" aria-hidden="true" /> Leads to follow</h3>
            <ul className="mt-3 space-y-2.5">
              {topic.leads.map((lead, index) => <li key={index} className="flex gap-2.5 text-[13.5px] leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{lead}</li>)}
            </ul>
          </section>
        ) : null}
      </div>
      </> : null}
    </div>
  );
}
