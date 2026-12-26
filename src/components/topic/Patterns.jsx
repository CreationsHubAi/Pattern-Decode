import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Calculator, Hash, Plus, Shapes, X } from "lucide-react";
import { Empty, PageTitle, Tag, Tone } from "@/components/Bits";
import { CIPHERS, DATE_METHODS, daysBetween, findMatches, gematria, numbersOf, parseDate, patternItems } from "@/lib/patterns";
import { ENTITY } from "@/lib/standing";
import { useStored } from "@/lib/theme";

// Numbers in the middle, the names and dates that produce them around the edge.
function NumberWeb({ matches, picked, onPick }) {
  const top = matches.slice(0, 8);
  const items = useMemo(() => {
    const seen = new Map();
    for (const match of top) for (const hit of match.items) if (!seen.has(hit.id)) seen.set(hit.id, hit);
    return [...seen.values()];
  }, [top]);
  if (!top.length) return null;
  const R = 250;
  const r = 110;
  const pos = (i, n, radius) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  };
  const itemAt = new Map(items.map((item, i) => [item.id, pos(i, items.length, R)]));
  return (
    <svg viewBox="-470 -300 940 600" className="w-full" role="img" aria-label="Numbers shared between names and dates">
      {top.map((match, i) => {
        const [nx, ny] = pos(i, top.length, r);
        const on = picked === match.value;
        const faded = picked !== null && !on;
        return [...new Set(match.items.map((hit) => hit.id))].map((id) => {
          const [ix, iy] = itemAt.get(id);
          return (
            <motion.line key={`${match.value}${id}`} x1={nx} y1={ny} x2={ix} y2={iy} stroke="hsl(var(--st-lead))" strokeWidth={on ? 2.2 : 1.2} initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: faded ? 0.08 : on ? 0.9 : 0.35 }} transition={{ duration: 0.6, delay: i * 0.05 }} className={on ? "edge-traced" : undefined} />
          );
        });
      })}
      {items.map((item) => {
        const [x, y] = itemAt.get(item.id);
        const lit = picked === null || top.find((m) => m.value === picked)?.items.some((hit) => hit.id === item.id);
        const label = item.label.length > 22 ? `${item.label.slice(0, 21)}…` : item.label;
        const anchor = x > 40 ? "start" : x < -40 ? "end" : "middle";
        return (
          <g key={item.id} opacity={lit ? 1 : 0.25} style={{ transition: "opacity 200ms" }}>
            <circle cx={x} cy={y} r={6} fill={item.kind === "date" ? "hsl(var(--et-event))" : "hsl(var(--primary))"} />
            <text x={x + (anchor === "start" ? 12 : anchor === "end" ? -12 : 0)} y={y + (anchor === "middle" ? (y > 0 ? 22 : -14) : 4)} textAnchor={anchor} fontSize="12" fontWeight="500" fill="hsl(var(--foreground))">{label}</text>
          </g>
        );
      })}
      {top.map((match, i) => {
        const [x, y] = pos(i, top.length, r);
        const on = picked === match.value;
        return (
          <motion.g key={match.value} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: i * 0.05 }} className="cursor-pointer" onClick={() => onPick(on ? null : match.value)}>
            <circle cx={x} cy={y} r={on ? 27 : 23} fill={on ? "hsl(var(--st-lead))" : "hsl(var(--card))"} stroke="hsl(var(--st-lead))" strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill={on ? "hsl(var(--background))" : "hsl(var(--st-lead))"}>{match.value}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

// Gematria, date numerology and the symbols in the topic. This is a separate layer: a shared
// number is an observation, not a source, and it never moves where a claim stands.
export default function Patterns({ topic, onSelect }) {
  const [phrases, setPhrases] = useStored(`truth_phrases_${topic.id}`, []);
  const [draft, setDraft] = useState("");
  const [picked, setPicked] = useState(null);

  const items = useMemo(() => patternItems(topic, phrases), [topic, phrases]);
  const matches = useMemo(() => findMatches(items), [items]);
  const symbols = (topic.entities || []).filter((e) => e.type === "symbol" || e.meaning);
  const dated = (topic.events || []).filter((e) => parseDate(e.date));
  const spans = useMemo(() => {
    const out = [];
    for (let i = 0; i < dated.length; i += 1) {
      for (let j = i + 1; j < dated.length; j += 1) out.push({ a: dated[i], b: dated[j], days: daysBetween(dated[i].date, dated[j].date) });
    }
    return out.slice(0, 12);
  }, [dated]);
  const live = draft.trim() ? gematria(draft) : null;

  const add = (event) => {
    event.preventDefault();
    const phrase = draft.trim().slice(0, 80);
    if (phrase && gematria(phrase) && !phrases.includes(phrase)) setPhrases([...phrases, phrase]);
    setDraft("");
  };
  const open = (hit) => {
    if (/^e\d/.test(hit.id)) onSelect({ type: "entity", id: hit.id });
    if (/^t\d/.test(hit.id)) onSelect({ type: "event", id: hit.id });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle icon={Hash} title="Patterns">
        Gematria, date numerology and symbolism across the names and dates in this topic. Add your own words and phrases to test them against it.
      </PageTitle>
      <p className="mt-4 rounded-xl border border-st-lead/30 bg-st-lead/10 px-4 py-3 text-[13.5px] leading-relaxed">
        <span className="font-semibold text-st-lead">A separate layer.</span> A shared number is a pattern you can observe, not a source. With four ciphers and a handful of names, some matches turn up by chance alone, so nothing here changes where a claim stands.
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold"><Shapes className="h-5 w-5 text-st-lead" aria-hidden="true" /> Shared numbers</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">Select a number to see which names and dates arrive at it.</p>
          {matches.length ? <NumberWeb matches={matches} picked={picked} onPick={setPicked} /> : <p className="mt-6 text-sm text-muted-foreground">No two names or dates in this topic share a number yet. Add a phrase to test one.</p>}
        </section>

        <section className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold"><Calculator className="h-5 w-5 text-primary" aria-hidden="true" /> Calculator</h3>
          <form onSubmit={add} className="mt-3 flex gap-2">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="A name, word or phrase" aria-label="A name, word or phrase to calculate" className="field" maxLength={80} />
            <button type="submit" className="btn shrink-0 px-4" disabled={!live} aria-label="Add this phrase to the topic's patterns"><Plus className="h-4 w-4" /></button>
          </form>
          <dl className="mt-4 grid grid-cols-2 gap-2">
            {CIPHERS.map((cipher) => (
              <div key={cipher.id} className="rounded-xl border border-border px-3 py-2.5" title={cipher.how}>
                <dt className="text-[11px] text-muted-foreground">{cipher.label}</dt>
                <dd className="text-xl font-semibold text-primary">{live ? live[cipher.id] : "–"}</dd>
              </div>
            ))}
          </dl>
          {phrases.length ? (
            <>
              <h4 className="eyebrow mb-2 mt-5">Your phrases (kept in this browser)</h4>
              <ul className="flex flex-wrap gap-1.5">
                {phrases.map((phrase) => (
                  <li key={phrase} className="flex items-center gap-1 rounded-full border border-border bg-background py-1 pl-3 pr-1 text-[13px]">
                    {phrase}
                    <button type="button" onClick={() => setPhrases(phrases.filter((p) => p !== phrase))} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-muted" aria-label={`Remove ${phrase}`}><X className="h-3 w-3" /></button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <details className="mt-5 text-[13px] text-muted-foreground">
            <summary className="cursor-pointer font-medium text-foreground">How the numbers are worked out</summary>
            <ul className="mt-2 space-y-1.5">
              {[...CIPHERS, ...DATE_METHODS].map((method) => <li key={method.id}><span className="font-medium text-foreground">{method.label}:</span> {method.how}</li>)}
            </ul>
          </details>
        </section>
      </div>

      {matches.length ? (
        <section className="mt-8">
          <h3 className="eyebrow mb-3">Every match ({matches.length})</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {matches.slice(0, 24).map((match) => (
              <button key={match.value} type="button" onClick={() => setPicked(picked === match.value ? null : match.value)} className={`panel p-4 text-left ${picked === match.value ? "ring-2 ring-st-lead" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-11 min-w-11 items-center justify-center rounded-xl bg-st-lead/10 px-2 text-lg font-bold text-st-lead">{match.value}</span>
                  <span className="text-[13px] text-muted-foreground">{match.count} items arrive at this number</span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {match.items.map((hit, index) => (
                    <li key={index} className="flex items-center justify-between gap-3 text-[13px]">
                      <span role="link" tabIndex={0} onClick={(event) => { event.stopPropagation(); open(hit); }} onKeyDown={(event) => event.key === "Enter" && open(hit)} className="truncate font-medium hover:text-primary">{hit.label}</span>
                      <Tag>{hit.methodLabel}</Tag>
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section>
          <h3 className="eyebrow mb-3">Symbols on record ({symbols.length})</h3>
          {symbols.length ? (
            <div className="space-y-3">
              {symbols.map((symbol) => (
                <button key={symbol.id} type="button" onClick={() => onSelect({ type: "entity", id: symbol.id })} className="panel block w-full p-4 text-left hover:border-primary/40">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[14px] font-semibold">{symbol.label}</span>
                    <Tone tone="lead">{(ENTITY[symbol.type] || ENTITY.symbol).label}</Tone>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{symbol.meaning || symbol.description}</p>
                </button>
              ))}
            </div>
          ) : (
            <Empty icon={Shapes} title="No symbols recorded">None of the sources so far describes a symbol, emblem or name and what it means. If you have one that does, add it from the Contribute tab.</Empty>
          )}
        </section>

        <section>
          <h3 className="eyebrow mb-3">Dates and the time between them</h3>
          {dated.length ? (
            <div className="panel overflow-hidden">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr><th className="px-3 py-2 font-medium">Date</th>{DATE_METHODS.map((m) => <th key={m.id} className="px-2 py-2 font-medium" title={m.how}>{m.label.split(" ")[0]}</th>)}</tr>
                </thead>
                <tbody>
                  {dated.map((event) => {
                    const numbers = Object.fromEntries(numbersOf({ kind: "date", date: event.date }).map((n) => [n.method, n.value]));
                    return (
                      <tr key={event.id} className="border-t border-border">
                        <td className="px-3 py-2"><button type="button" onClick={() => onSelect({ type: "event", id: event.id })} className="text-left font-medium hover:text-primary">{event.date}<span className="block max-w-[180px] truncate text-xs font-normal text-muted-foreground">{event.title}</span></button></td>
                        {DATE_METHODS.map((m) => <td key={m.id} className="px-2 py-2 font-semibold text-st-lead">{numbers[m.id]}</td>)}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {spans.length ? (
                <ul className="border-t border-border p-3 text-[13px]">
                  {spans.map((span, index) => (
                    <li key={index} className="flex justify-between gap-3 py-1"><span className="truncate text-muted-foreground">{span.a.date} → {span.b.date}</span><span className="font-semibold">{span.days.toLocaleString()} days</span></li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <Empty icon={Calculator} title="No full dates yet">Date numerology needs an exact day. The events in this topic are dated only to the year or month so far.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}
