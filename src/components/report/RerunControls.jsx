import React, { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { CIPHERS, parseTargets } from "@/lib/patternReport";

// Test different numbers or ciphers on the same facts. No new fact gathering, so it is quick.
export default function RerunControls({ report, busy, onRerun }) {
  const [numbers, setNumbers] = useState((report.targets || []).join(", "));
  const [ciphers, setCiphers] = useState(report.ciphers?.length ? report.ciphers : CIPHERS.map((c) => c.key));

  const toggle = (key) =>
    setCiphers((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onRerun({ targets: parseTargets(numbers), ciphers });
      }}
      className="rounded-md border border-border/60 bg-card/30 p-4"
    >
      <div className="label-xs text-muted-foreground/60">Re-test these facts</div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={numbers}
          onChange={(event) => setNumbers(event.target.value)}
          placeholder="Numbers to test, e.g. 33, 47"
          aria-label="Numbers to test"
          className="h-10 flex-1 rounded-md border border-border/70 bg-transparent px-3 font-mono text-[13px] outline-none focus:border-primary/50"
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-primary/50 px-4 label-xs text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
          Re-run
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CIPHERS.map((cipher) => {
          const active = ciphers.includes(cipher.key);
          return (
            <button
              key={cipher.key}
              type="button"
              title={cipher.rule}
              aria-pressed={active}
              onClick={() => toggle(cipher.key)}
              disabled={busy}
              className={`rounded-full border px-2.5 py-1 label-xs transition-colors ${
                active ? "border-primary/50 text-primary" : "border-border/60 text-muted-foreground/50 line-through"
              }`}
            >
              {cipher.label}
            </button>
          );
        })}
      </div>
    </form>
  );
}
