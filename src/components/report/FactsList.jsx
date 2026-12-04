import React from "react";
import { ExternalLink } from "lucide-react";
import { SOURCE_CHECK, STATUS, factValue } from "@/lib/patternReport";

const ORDER = ["verified", "conflicting", "unverified"];
const HEADINGS = {
  verified: "Verified facts",
  conflicting: "Conflicting: sources disagree, not used for verdicts",
  unverified: "Unverified: not enough support, not used for verdicts",
};

function FactRow({ fact }) {
  const status = STATUS[fact.status] || STATUS.unverified;
  return (
    <li className="grid gap-1 border-b border-border/40 py-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:gap-6">
      <div className="min-w-0">
        <div className="flex items-start gap-2">
          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
          <div className="min-w-0">
            <div className="text-[13.5px] leading-snug text-foreground/90">{fact.label}</div>
            <div className="mt-0.5 font-mono text-[12px] text-muted-foreground">
              {factValue(fact)}
              {fact.entity ? <span className="text-muted-foreground/55"> · {fact.entity}</span> : null}
            </div>
            <div className="mt-1 text-[11.5px] text-muted-foreground/65">{fact.status_reason}</div>
          </div>
        </div>
      </div>
      <ul className="min-w-0 space-y-1 pl-3.5 sm:pl-0">
        {(fact.sources || []).map((source) => (
          <li key={source.url} className="min-w-0 text-[11.5px] leading-snug">
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 text-primary/80 hover:text-primary"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{source.outlet || source.title || source.url}</span>
            </a>
            <span className="text-muted-foreground/55">
              {" "}
              · {source.type} · {SOURCE_CHECK[source.check] || "not checked"}
              {source.check === "ok" && source.mentions === false ? " · page does not mention it" : ""}
            </span>
          </li>
        ))}
        {!fact.sources?.length ? <li className="text-[11.5px] text-muted-foreground/55">No source</li> : null}
      </ul>
    </li>
  );
}

export default function FactsList({ facts }) {
  return (
    <div className="space-y-8">
      {ORDER.map((key) => {
        const items = (facts || []).filter((fact) => (fact.status || "unverified") === key);
        if (!items.length) return null;
        return (
          <div key={key}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className={`label-xs ${STATUS[key].className}`}>{HEADINGS[key]}</h3>
              <span className="label-xs text-muted-foreground/45">{items.length}</span>
            </div>
            <ul className="mt-2">
              {items.map((fact) => (
                <FactRow key={fact.id} fact={fact} />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
