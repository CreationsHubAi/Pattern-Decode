import React, { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { CIPHERS, CIPHER_KEYS, parseTargets, suggestTargets } from "@/lib/patternReport";

const PRESETS = [
  { query: "Jensen Huang's career at Nvidia", numbers: "33" },
  { query: "The 2026 Colombia 7.4 earthquake", numbers: "47, 74" },
  { query: "Apollo 11 mission timeline", numbers: "11, 33" },
  { query: "The founding of the Federal Reserve", numbers: "13, 23" },
];

export default function SearchConsole({ busy, stage, onSearch }) {
  const [query, setQuery] = useState("");
  const [numbers, setNumbers] = useState("");
  const [numbersTouched, setNumbersTouched] = useState(false);
  const [ciphers, setCiphers] = useState(CIPHER_KEYS);
  const ready = query.trim().length >= 3 && !busy;

  const updateQuery = (value) => {
    setQuery(value);
    if (!numbersTouched) setNumbers(suggestTargets(value).join(", "));
  };

  const toggleCipher = (key) => {
    setCiphers((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!ready) return;
    onSearch({ query: query.trim(), targets: parseTargets(numbers), ciphers });
  };

  return (
    <div>
      <form onSubmit={submit}>
        <div className="rounded-lg border border-border/80 bg-card/40 p-1.5 transition-colors focus-within:border-primary/40">
          <div className="flex flex-col gap-1.5 sm:flex-row">
            <input
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="e.g. Jensen Huang's career at Nvidia"
              aria-label="Research question"
              className="h-14 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground/45"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={!ready}
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-7 label-xs text-primary-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {busy ? "Working" : "Search"}
              {!busy ? <ArrowRight className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
          <div className="flex flex-col gap-1 border-t border-border/60 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3">
            <label htmlFor="numbers" className="label-xs shrink-0 text-muted-foreground/60">
              Numbers to test
            </label>
            <input
              id="numbers"
              value={numbers}
              onChange={(event) => {
                setNumbers(event.target.value);
                setNumbersTouched(true);
              }}
              placeholder="e.g. 33, 47 (leave empty to just list the numbers found)"
              className="h-8 flex-1 bg-transparent font-mono text-[13px] outline-none placeholder:text-muted-foreground/40"
              disabled={busy}
            />
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="label-xs mr-1 text-muted-foreground/45">Ciphers</span>
        {CIPHERS.map((cipher) => {
          const active = ciphers.includes(cipher.key);
          return (
            <button
              key={cipher.key}
              type="button"
              title={cipher.rule}
              onClick={() => toggleCipher(cipher.key)}
              disabled={busy}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1.5 label-xs transition-colors ${
                active
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border/70 text-muted-foreground/60 line-through hover:text-foreground"
              }`}
            >
              {cipher.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
        <span className="label-xs text-muted-foreground/45">Try</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.query}
            type="button"
            onClick={() => {
              setQuery(preset.query);
              setNumbers(preset.numbers);
              setNumbersTouched(true);
            }}
            disabled={busy}
            className="text-left text-[13px] text-muted-foreground/75 underline decoration-border/70 decoration-1 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/60"
          >
            {preset.query}
          </button>
        ))}
      </div>

      {busy ? (
        <p className="mt-5 font-mono text-[11px] tracking-wider text-primary/70">{stage}</p>
      ) : null}
    </div>
  );
}
