import React from "react";
import { motion } from "framer-motion";
import { CalendarDays } from "lucide-react";
import { Empty, PageTitle, StandingChip, Tag } from "@/components/Bits";
import { byId } from "@/lib/standing";

const yearOf = (date) => String(date || "").match(/\d{4}/)?.[0] || "";

// Dated events in order, each tied to the sources that record it and the claims it bears on.
export default function Timeline({ topic, selected, onSelect }) {
  const events = topic.events || [];
  if (!events.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Empty icon={CalendarDays} title="No dated events yet">The sources found so far do not date anything precisely enough to place on a timeline. Adding a dated record will start one.</Empty>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle icon={CalendarDays} title="Timeline">
        What happened, what was published and what was admitted, in order. Each event is tied to the sources that record it.
      </PageTitle>
      <ol className="relative mt-8">
        <span className="absolute bottom-0 left-[15px] top-0 w-px bg-border md:left-1/2" aria-hidden="true" />
        {events.map((event, index) => {
          const right = index % 2 === 1;
          const newYear = index === 0 || yearOf(events[index - 1].date) !== yearOf(event.date);
          const claims = (event.claims || []).map((id) => byId(topic.claims, id)).filter(Boolean);
          const active = selected?.id === event.id;
          return (
            <li key={event.id} className="relative pb-8 pl-11 md:pl-0">
              {newYear ? (
                <div className="relative z-10 mb-4 flex md:justify-center">
                  <span className="-ml-11 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background md:ml-0">{yearOf(event.date)}</span>
                </div>
              ) : null}
              <span className={`absolute left-[9px] mt-5 h-[13px] w-[13px] rounded-full border-[3px] border-background md:left-1/2 md:-ml-[6.5px] ${active ? "bg-primary" : "bg-primary/60"}`} aria-hidden="true" />
              <motion.button
                type="button"
                onClick={() => onSelect({ type: "event", id: event.id })}
                initial={{ opacity: 0, x: right ? 24 : -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ type: "spring", stiffness: 200, damping: 26 }}
                className={`panel block w-full p-4 text-left transition-shadow hover:shadow-[0_4px_16px_rgba(60,64,67,0.12)] md:w-[calc(50%-28px)] ${right ? "md:ml-[calc(50%+28px)]" : ""} ${active ? "ring-2 ring-primary" : ""}`}
              >
                <div className="text-xs font-semibold text-primary">{event.date}</div>
                <h3 className="mt-1 text-[15px] font-semibold leading-snug">{event.title}</h3>
                {event.description ? <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{event.description}</p> : null}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Tag>{(event.docs || []).length} source{(event.docs || []).length === 1 ? "" : "s"}</Tag>
                  {claims.slice(0, 3).map((claim) => <StandingChip key={claim.id} standing={claim.standing} />)}
                </div>
              </motion.button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
