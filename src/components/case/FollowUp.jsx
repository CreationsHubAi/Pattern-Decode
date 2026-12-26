import React, { useState } from "react";
import { Loader2, Search } from "lucide-react";

// A search inside a case. What it finds is added to the case, not saved as a new one.
export default function FollowUp({ busy, error, onSearch }) {
  const [query, setQuery] = useState("");
  const ready = query.trim().length >= 3 && !busy;

  const submit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    if (await onSearch(query.trim())) setQuery("");
  };

  return (
    <form onSubmit={submit} className="panel mb-5 p-4 sm:px-6">
      <label htmlFor="followup" className="font-bold">Search further in this case</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="followup"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="A name, a question or a detail to dig into"
          maxLength={300}
          disabled={busy}
          className="field h-11 min-w-0 flex-1"
        />
        <button type="submit" disabled={!ready} className="btn btn-sticker h-11 px-5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          {busy ? "Searching" : "Add to this case"}
        </button>
      </div>
      {busy ? (
        <p role="status" className="mt-2 text-[14.5px] text-muted-foreground">
          Searching and checking sources. This usually takes one to three minutes; keep this page open.
        </p>
      ) : (
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          New sources, claims, connections and places are added to this case. Nothing already here is changed.
        </p>
      )}
      {error ? <p role="alert" className="mt-2 text-[14.5px] font-medium text-destructive">{error}</p> : null}
    </form>
  );
}
