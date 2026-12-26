import React, { useState } from "react";
import { ArrowRight, FilePlus2, Loader2, X } from "lucide-react";
import { LENSES, PRESETS } from "@/lib/caseModel";

const MAX_DOCS = 3;

export default function SearchConsole({ busy, onInvestigate }) {
  const [query, setQuery] = useState("");
  const [lens, setLens] = useState("any");
  const [docs, setDocs] = useState([]);
  const ready = query.trim().length >= 3 && !busy;

  const submit = (event) => {
    event.preventDefault();
    if (!ready) return;
    onInvestigate(query.trim(), lens, docs.filter((doc) => doc.title.trim() && doc.text.trim().length > 40));
  };
  const patch = (index, change) => setDocs((list) => list.map((doc, i) => (i === index ? { ...doc, ...change } : doc)));

  return (
    <div>
      <form onSubmit={submit}>
        <div className="rounded-lg border border-border/80 bg-card/40 p-1.5 transition-colors focus-within:border-primary/40">
          <div className="flex flex-col gap-1.5 sm:flex-row">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Which conspiracy theory do you want to test?"
              aria-label="Which conspiracy theory do you want to test?"
              maxLength={300}
              className="h-14 min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground/45"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={!ready}
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-7 label-xs text-primary-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {busy ? "Testing" : "Test it"}
              {!busy ? <ArrowRight className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="label-xs mr-1 text-muted-foreground/45">Field</span>
          {LENSES.map((option) => {
            const active = lens === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setLens(option.value)}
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

        {docs.map((doc, index) => (
          <div key={index} className="mt-4 rounded-md border border-border/70 bg-card/30 p-3">
            <div className="flex items-center gap-2">
              <input
                value={doc.title}
                onChange={(event) => patch(index, { title: event.target.value })}
                placeholder="Name of the document, e.g. Senate hearing transcript, 1977, page 12"
                aria-label="Name of the document"
                maxLength={160}
                disabled={busy}
                className="h-9 min-w-0 flex-1 rounded-sm border border-border/60 bg-background/60 px-3 text-[13.5px] outline-none focus:border-primary/40"
              />
              <button
                type="button"
                onClick={() => setDocs((list) => list.filter((_, i) => i !== index))}
                aria-label="Remove this document"
                disabled={busy}
                className="rounded-sm p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              value={doc.text}
              onChange={(event) => patch(index, { text: event.target.value })}
              placeholder="Paste the text of the document here. It is compared with everything else that is found."
              aria-label="Text of the document"
              maxLength={40000}
              rows={5}
              disabled={busy}
              className="mt-2 w-full resize-y rounded-sm border border-border/60 bg-background/60 p-3 text-[13.5px] leading-relaxed outline-none focus:border-primary/40"
            />
          </div>
        ))}
        {docs.length < MAX_DOCS ? (
          <button
            type="button"
            onClick={() => setDocs((list) => [...list, { title: "", text: "" }])}
            disabled={busy}
            className="mt-4 inline-flex items-center gap-2 label-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <FilePlus2 className="h-3.5 w-3.5" /> Add a document of your own to compare
          </button>
        ) : null}
      </form>

      <div className="mt-6">
        <span className="label-xs text-muted-foreground/45">Try</span>
        <div className="mt-2 flex flex-col items-start gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.query}
              type="button"
              onClick={() => {
                setQuery(preset.query);
                setLens(preset.lens);
              }}
              disabled={busy}
              className="text-left text-[13.5px] text-muted-foreground/80 underline decoration-border/70 decoration-1 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/60"
            >
              {preset.query}
            </button>
          ))}
        </div>
      </div>

      {busy ? (
        <p role="status" className="mt-5 font-mono text-[11px] leading-relaxed tracking-wider text-primary/70">
          Finding documents for and against the theory, opening each page to check the quotes,
          then grading each claim · usually one to three minutes. Keep this page open.
        </p>
      ) : null}
    </div>
  );
}
