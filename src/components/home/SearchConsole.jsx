import React, { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { DOMAINS, PRESETS } from "@/lib/domains";

export default function SearchConsole({ busy, onDecode }) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("any");
  const ready = query.trim().length >= 3 && !busy;

  const submit = (event) => {
    event.preventDefault();
    if (!ready) return;
    onDecode(query.trim(), domain);
  };

  return (
    <div>
      <form onSubmit={submit}>
        <div className="rounded-lg border border-border/80 bg-card/40 p-1.5 transition-colors focus-within:border-primary/40">
          <div className="flex flex-col gap-1.5 sm:flex-row">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. the transhumanism agenda in actors"
              aria-label="Pattern to decode"
              className="h-14 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground/45"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={!ready}
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-7 label-xs text-primary-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {busy ? "Tracing" : "Decode"}
              {!busy ? <ArrowRight className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="label-xs mr-1 text-muted-foreground/45">Field</span>
        {DOMAINS.map((option) => {
          const active = domain === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setDomain(option.value)}
              disabled={busy}
              className={`rounded-full border px-3 py-1.5 label-xs transition-colors ${
                active
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
        <span className="label-xs text-muted-foreground/45">Try</span>
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setQuery(preset)}
            disabled={busy}
            className="text-left text-[13px] text-muted-foreground/75 underline decoration-border/70 decoration-1 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/60"
          >
            {preset}
          </button>
        ))}
      </div>

      {busy ? (
        <p className="mt-5 font-mono text-[11px] tracking-wider text-primary/70">
          Reading sources across the web and wiring the map · usually 15–40 seconds
        </p>
      ) : null}
    </div>
  );
}