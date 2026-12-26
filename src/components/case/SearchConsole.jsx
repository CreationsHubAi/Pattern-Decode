import React, { useState } from "react";
import { FilePlus2, Loader2, Search, X } from "lucide-react";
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
    <form onSubmit={submit} className="panel p-4 sm:p-6">
      <label htmlFor="query" className="text-lg font-bold">What do you want to investigate?</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="query"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="For example: was the Nashville Parthenon really a temporary building?"
          maxLength={300}
          disabled={busy}
          className="field h-12 min-w-0 flex-1"
        />
        <button type="submit" disabled={!ready} className="btn btn-sticker h-12 px-6 text-[15px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          {busy ? "Investigating" : "Investigate"}
        </button>
      </div>

      {busy ? (
        <p role="status" className="mt-3 rounded bg-sticker/25 px-3 py-2 text-[14.5px] font-medium">
          Finding documents on both sides, opening each page to check the quotes, then grading the
          claims. This usually takes one to three minutes. Keep this page open.
        </p>
      ) : null}

      <fieldset className="mt-4" disabled={busy}>
        <legend className="label-xs text-muted-foreground">Field</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {LENSES.map((option) => {
            const active = lens === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setLens(option.value)}
                className={`rounded border px-3 py-1.5 text-sm transition-colors ${
                  active ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input bg-card text-foreground hover:border-primary"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {docs.map((doc, index) => (
        <div key={index} className="mt-4 rounded border border-border bg-secondary p-3">
          <div className="flex items-center gap-2">
            <input
              value={doc.title}
              onChange={(event) => patch(index, { title: event.target.value })}
              placeholder="Name of the document, e.g. Official Guide, 1897, page 73"
              aria-label="Name of the document"
              maxLength={160}
              disabled={busy}
              className="field h-10 min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={() => setDocs((list) => list.filter((_, i) => i !== index))}
              aria-label="Remove this document"
              disabled={busy}
              className="rounded p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" />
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
            className="field mt-2 resize-y py-2 leading-relaxed"
          />
        </div>
      ))}
      {docs.length < MAX_DOCS ? (
        <button
          type="button"
          onClick={() => setDocs((list) => [...list, { title: "", text: "" }])}
          disabled={busy}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-link"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" /> Add a document of your own to compare
        </button>
      ) : null}

      <div className="mt-5 border-t border-border pt-4">
        <p className="label-xs text-muted-foreground">Or start from one of these</p>
        <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
          {PRESETS.map((preset) => (
            <li key={preset.query}>
              <button
                type="button"
                onClick={() => {
                  setQuery(preset.query);
                  setLens(preset.lens);
                }}
                disabled={busy}
                className="text-left text-[14.5px] text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                {preset.query}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
