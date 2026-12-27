import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Check, FileText, MapPin, PlusCircle, Quote, Telescope, X } from "lucide-react";
import { Out, StandingChip, Tag, Tone } from "@/components/Bits";
import { ENTITY, KIND, STANDING, byId, sourceFrom } from "@/lib/standing";
import { CasePoints } from "@/components/topic/Claims";

function Stat({ value, label, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card px-2 py-2.5 text-center">
      <div className="text-lg font-semibold" style={tone ? { color: `hsl(var(--st-${tone}))` } : { color: "hsl(var(--primary))" }}>{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

function Row({ onClick, title, meta, right }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/50">
      <span className="min-w-0">
        <span className="block text-[13.5px] font-medium leading-snug">{title}</span>
        {meta ? <span className="mt-0.5 block truncate text-xs text-muted-foreground">{meta}</span> : null}
      </span>
      {right}
    </button>
  );
}

function Group({ title, count, children }) {
  return (
    <section className="mt-5">
      <h3 className="eyebrow mb-2">{title}{count !== undefined ? ` (${count})` : ""}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function Passage({ passage }) {
  return (
    <blockquote className="rounded-xl border border-border bg-muted/50 p-3">
      <p className="text-[13.5px] leading-relaxed">“{passage.text}”</p>
      <footer className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        {passage.check === "found" ? (
          <Tone tone="established" dot={false}><Check className="h-3 w-3" aria-hidden="true" /> Wording confirmed on the page</Tone>
        ) : (
          <Tag>Wording not checked</Tag>
        )}
        {passage.locator ? <span>{passage.locator}</span> : null}
      </footer>
    </blockquote>
  );
}

function SourceRows({ topic, ids, onSelect }) {
  return ids.map((id) => {
    const doc = byId(topic.sources, id);
    if (!doc) return null;
    return <Row key={id} onClick={() => onSelect({ type: "source", id })} title={doc.title} meta={[KIND[doc.kind], sourceFrom(doc), doc.date].filter(Boolean).join(" · ")} />;
  });
}

function ClaimRows({ topic, claims, onSelect }) {
  return claims.map((claim) => (
    <Row key={claim.id} onClick={() => onSelect({ type: "claim", id: claim.id })} title={claim.text} right={<StandingChip standing={claim.standing} />} />
  ));
}

function ClaimBody({ topic, claim, onSelect }) {
  const events = (topic.events || []).filter((e) => (e.claims || []).includes(claim.id));
  const places = (topic.places || []).filter((p) => (p.claims || []).includes(claim.id));
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat value={(claim.supports || []).length} label="Backing" tone="established" />
        <Stat value={(claim.disputes || []).length} label="Disputing" tone="rejected" />
        <Stat value={events.length + places.length} label="Dates & places" />
      </div>
      <div className="mt-4 rounded-xl border p-3.5" style={{ borderColor: `hsl(var(--st-${claim.standing}) / 0.35)`, background: `hsl(var(--st-${claim.standing}) / 0.07)` }}>
        <div className="text-[13px] font-semibold" style={{ color: `hsl(var(--st-${claim.standing}))` }}>Where it stands: {STANDING[claim.standing].label}</div>
        <p className="mt-1 text-[13.5px] leading-relaxed">{claim.note}</p>
      </div>
      {claim.reason ? <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">{claim.reason}</p> : null}
      {claim.would_settle ? (
        <div className="mt-4 rounded-xl border border-dashed border-primary/40 bg-secondary/40 p-3.5">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-primary"><Telescope className="h-4 w-4" aria-hidden="true" /> What would settle it</div>
          <p className="mt-1 text-[13.5px] leading-relaxed">{claim.would_settle}</p>
        </div>
      ) : null}
      {claim.case_for ? (
        <Group title="The case for it">
          {claim.case_for.argument ? <p className="text-[14px] leading-relaxed">{claim.case_for.argument}</p> : null}
          <CasePoints topic={topic} points={claim.case_for.points} onSelect={onSelect} />
          <p className="text-xs text-muted-foreground">An argument to test. It does not change where the claim stands.</p>
        </Group>
      ) : null}
      {(claim.supports || []).length ? <Group title="Sources that back it" count={claim.supports.length}><SourceRows topic={topic} ids={claim.supports} onSelect={onSelect} /></Group> : null}
      {(claim.disputes || []).length ? <Group title="Sources that dispute it" count={claim.disputes.length}><SourceRows topic={topic} ids={claim.disputes} onSelect={onSelect} /></Group> : null}
      {events.length ? (
        <Group title="On the timeline" count={events.length}>
          {events.map((event) => <Row key={event.id} onClick={() => onSelect({ type: "event", id: event.id })} title={event.title} meta={event.date} />)}
        </Group>
      ) : null}
      {places.length ? (
        <Group title="Places" count={places.length}>
          {places.map((place) => <Row key={place.id} onClick={() => onSelect({ type: "place", id: place.id })} title={place.name} meta={place.date} />)}
        </Group>
      ) : null}
    </>
  );
}

function SourceBody({ topic, doc, onSelect }) {
  const backs = (topic.claims || []).filter((c) => (c.supports || []).includes(doc.id));
  const disputes = (topic.claims || []).filter((c) => (c.disputes || []).includes(doc.id));
  const picture = doc.file_type === "image" ? doc.file : doc.image;
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat value={(doc.passages || []).length} label="Quotations" />
        <Stat value={backs.length} label="Claims backed" tone="established" />
        <Stat value={disputes.length} label="Claims disputed" tone="rejected" />
      </div>
      {picture ? <img src={picture} alt="" loading="lazy" className="mt-4 max-h-64 w-full rounded-xl border border-border object-cover" /> : null}
      {doc.origin === "contributed" ? (
        <p className="mt-4 rounded-xl border border-st-lead/30 bg-st-lead/10 p-3 text-[13px] leading-relaxed">
          Added by {doc.contributed_by || "a researcher"}. Its origin has not been checked, so it can back a claim but does not count as one of the two independent sources a claim needs to be established.
          {doc.provenance ? <span className="mt-1 block text-muted-foreground">Where it came from: {doc.provenance}</span> : null}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
        <Out href={doc.url}>Open the source</Out>
        <Out href={doc.file}>Open the file</Out>
      </div>
      {(doc.passages || []).length ? (
        <Group title="What it says" count={doc.passages.length}>
          {doc.passages.map((passage, index) => <Passage key={index} passage={passage} />)}
        </Group>
      ) : null}
      {backs.length ? <Group title="Claims it backs" count={backs.length}><ClaimRows topic={topic} claims={backs} onSelect={onSelect} /></Group> : null}
      {disputes.length ? <Group title="Claims it disputes" count={disputes.length}><ClaimRows topic={topic} claims={disputes} onSelect={onSelect} /></Group> : null}
    </>
  );
}

function EntityBody({ topic, entity, onSelect }) {
  const links = (topic.links || []).filter((l) => l.source === entity.id || l.target === entity.id);
  const events = (topic.events || []).filter((e) => (e.entities || []).includes(entity.id));
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat value={links.length} label="Connections" />
        <Stat value={links.filter((l) => l.standing === "established").length} label="On the record" tone="established" />
        <Stat value={events.length} label="Dated events" />
      </div>
      {entity.description ? <p className="mt-4 text-[14px] leading-relaxed">{entity.description}</p> : null}
      {entity.meaning ? (
        <div className="mt-4 rounded-xl border border-st-lead/30 bg-st-lead/10 p-3.5">
          <div className="text-[13px] font-semibold text-st-lead">What the sources say it means</div>
          <p className="mt-1 text-[13.5px] leading-relaxed">{entity.meaning}</p>
        </div>
      ) : null}
      {links.length ? (
        <Group title="Connections" count={links.length}>
          {links.map((link, index) => {
            const out = link.source === entity.id;
            const other = byId(topic.entities, out ? link.target : link.source);
            if (!other) return null;
            return (
              <div key={index} className="rounded-xl border border-border bg-card p-3">
                <button type="button" onClick={() => onSelect({ type: "entity", id: other.id })} className="flex w-full items-center justify-between gap-3 text-left">
                  <span className="text-[13.5px] leading-snug">
                    <span className="text-muted-foreground">{out ? link.relation : `${other.label} ${link.relation}`}</span>{" "}
                    <span className="font-medium">{out ? other.label : "this"}</span>
                  </span>
                  <Tone tone={link.standing === "established" ? "established" : "lead"}>{link.standing === "established" ? "On the record" : "Lead"}</Tone>
                </button>
                {link.note ? <p className="mt-1.5 text-xs text-muted-foreground">{link.note}</p> : null}
                {(link.docs || []).length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {link.docs.map((id) => (
                      <button key={id} type="button" onClick={() => onSelect({ type: "source", id })} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary">
                        <FileText className="h-3 w-3" aria-hidden="true" /> {(byId(topic.sources, id)?.title || id).slice(0, 34)}
                      </button>
                    ))}
                  </div>
                ) : <p className="mt-1.5 text-xs text-muted-foreground">No source records this link yet.</p>}
              </div>
            );
          })}
        </Group>
      ) : null}
      {events.length ? (
        <Group title="On the timeline" count={events.length}>
          {events.map((event) => <Row key={event.id} onClick={() => onSelect({ type: "event", id: event.id })} title={event.title} meta={event.date} />)}
        </Group>
      ) : null}
    </>
  );
}

function EventBody({ topic, event, onSelect }) {
  const claims = (topic.claims || []).filter((c) => (event.claims || []).includes(c.id));
  return (
    <>
      {event.description ? <p className="text-[14px] leading-relaxed">{event.description}</p> : null}
      {(event.docs || []).length ? <Group title="Recorded in" count={event.docs.length}><SourceRows topic={topic} ids={event.docs} onSelect={onSelect} /></Group> : null}
      {claims.length ? <Group title="Claims it bears on" count={claims.length}><ClaimRows topic={topic} claims={claims} onSelect={onSelect} /></Group> : null}
      {(event.entities || []).length ? (
        <Group title="Involved">
          {event.entities.map((id) => {
            const entity = byId(topic.entities, id);
            return entity ? <Row key={id} onClick={() => onSelect({ type: "entity", id })} title={entity.label} meta={(ENTITY[entity.type] || ENTITY.concept).label} /> : null;
          })}
        </Group>
      ) : null}
    </>
  );
}

function PlaceBody({ topic, place, onSelect }) {
  const claims = (topic.claims || []).filter((c) => (place.claims || []).includes(c.id));
  const routes = (topic.routes || []).filter((r) => r.from === place.id || r.to === place.id);
  return (
    <>
      {place.what_happened ? <p className="text-[14px] leading-relaxed">{place.what_happened}</p> : null}
      {claims.length ? <Group title="Claims it bears on" count={claims.length}><ClaimRows topic={topic} claims={claims} onSelect={onSelect} /></Group> : null}
      {routes.length ? (
        <Group title="Recorded links to other places" count={routes.length}>
          {routes.map((route, index) => (
            <Row
              key={index}
              onClick={() => onSelect({ type: "place", id: route.from === place.id ? route.to : route.from })}
              title={`${byId(topic.places, route.from)?.name} → ${byId(topic.places, route.to)?.name}`}
              meta={route.label}
              right={<Tone tone={route.standing === "established" ? "established" : "lead"}>{route.standing === "established" ? "On the record" : "Lead"}</Tone>}
            />
          ))}
        </Group>
      ) : null}
    </>
  );
}

function TopicBody({ topic }) {
  const text = (title, body) => (body ? (
    <section className="mt-5">
      <h3 className="eyebrow mb-1.5">{title}</h3>
      <p className="text-[14px] leading-relaxed">{body}</p>
    </section>
  ) : null);
  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        <Stat value={(topic.claims || []).length} label="Claims" />
        <Stat value={(topic.sources || []).length} label="Sources" />
        <Stat value={(topic.images || []).length + (topic.videos || []).length} label="Media" />
        <Stat value={(topic.contributions || []).length} label="Added" />
      </div>
      {text("The question being tested", topic.question)}
      {text("Where it stands today", topic.where_it_stands)}
      {text("In short", topic.summary)}
      {text("The facts it grew out of", topic.kernel)}
      {text("Where the theory comes from", topic.origin)}
      {text("The other side", topic.other_side)}
    </>
  );
}

// The panel that opens beside the page when something is selected, wherever it was selected.
export default function DetailPanel({ topic, selected, onSelect, onContribute }) {
  let head = null;
  let body = null;
  if (selected?.type === "claim") {
    const claim = byId(topic.claims, selected.id);
    if (claim) {
      head = { icon: Quote, eyebrow: claim.role === "theory" ? "The theory says" : "The record says", title: claim.text, chips: <StandingChip standing={claim.standing} /> };
      body = <ClaimBody topic={topic} claim={claim} onSelect={onSelect} />;
    }
  } else if (selected?.type === "source") {
    const doc = byId(topic.sources, selected.id);
    if (doc) {
      head = { icon: FileText, eyebrow: KIND[doc.kind] || "Source", title: doc.title, meta: [doc.author, doc.date, sourceFrom(doc)].filter(Boolean).join(" · ") };
      body = <SourceBody topic={topic} doc={doc} onSelect={onSelect} />;
    }
  } else if (selected?.type === "entity") {
    const entity = byId(topic.entities, selected.id);
    if (entity) {
      const meta = ENTITY[entity.type] || ENTITY.concept;
      head = { icon: meta.icon, color: meta.color, eyebrow: meta.label, title: entity.label };
      body = <EntityBody topic={topic} entity={entity} onSelect={onSelect} />;
    }
  } else if (selected?.type === "event") {
    const event = byId(topic.events, selected.id);
    if (event) {
      head = { icon: CalendarDays, eyebrow: event.date, title: event.title };
      body = <EventBody topic={topic} event={event} onSelect={onSelect} />;
    }
  } else if (selected?.type === "place") {
    const place = byId(topic.places, selected.id);
    if (place) {
      head = { icon: MapPin, eyebrow: place.date || "Place", title: place.name };
      body = <PlaceBody topic={topic} place={place} onSelect={onSelect} />;
    }
  } else if (selected?.type === "topic") {
    head = { icon: Telescope, eyebrow: "The theory", title: topic.title };
    body = <TopicBody topic={topic} />;
  }

  return (
    <AnimatePresence>
      {head ? (
        <motion.aside
          key="panel"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", stiffness: 320, damping: 34 }}
          className="no-print fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[480px] flex-col border-l border-border bg-background shadow-[-8px_0_32px_rgba(60,64,67,0.16)]"
          aria-label="Details"
        >
          <div className="flex items-start gap-3 border-b border-border bg-card p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: head.color || "hsl(var(--primary))" }}>
              <head.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="eyebrow">{head.eyebrow}</div>
              <h2 className="mt-0.5 text-[17px] font-semibold leading-snug">{head.title}</h2>
              {head.meta ? <div className="mt-1 text-xs text-muted-foreground">{head.meta}</div> : null}
              {head.chips ? <div className="mt-2 flex flex-wrap gap-1.5">{head.chips}</div> : null}
            </div>
            <button type="button" onClick={() => onSelect(null)} className="-mr-1.5 -mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <motion.div key={`${selected.type}${selected.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="min-h-0 flex-1 overflow-y-auto p-5">
            {body}
          </motion.div>
          <div className="border-t border-border bg-card p-4">
            <button type="button" onClick={() => onContribute(selected)} className="btn-ghost w-full border-primary/40 text-primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" /> Add a source, photo or correction
            </button>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
