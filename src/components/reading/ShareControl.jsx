import React, { useState } from "react";
import { Check, Copy, Globe, Loader2, Lock } from "lucide-react";
import { isShared, publishReading, shareUrl, unpublishReading } from "@/lib/share";

// Owner controls for the public link: copy it, unpublish it, publish it again. Readings saved
// before sharing existed have no link until the owner creates one.
export default function ShareControl({ reading, onChange }) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const shared = isShared(reading);
  const url = reading?.share_id ? shareUrl(reading.share_id) : "";

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      onChange(await action(reading));
    } catch {
      setError("The link couldn't be updated. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy failed. Select the link and copy it by hand.");
    }
  };

  return (
    <div className="rounded-md border border-border/60 bg-card/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 label-xs ${shared ? "text-primary/80" : "text-muted-foreground/60"}`}>
          {shared ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {shared ? "Public link · not indexed" : "Private"}
        </span>
        {shared ? (
          <button
            type="button"
            onClick={() => run(unpublishReading)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border/70 px-2.5 py-1.5 label-xs text-muted-foreground transition-colors hover:border-destructive/50 hover:text-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Unpublish
          </button>
        ) : (
          <button
            type="button"
            onClick={() => run(publishReading)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-sm border border-primary/50 bg-primary/10 px-2.5 py-1.5 label-xs text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {reading?.share_id ? "Publish again" : "Create public link"}
          </button>
        )}
      </div>

      {shared ? (
        <div className="mt-2.5 flex items-center gap-1.5">
          <input
            readOnly
            value={url}
            aria-label="Public link"
            onFocus={(event) => event.target.select()}
            className="h-8 min-w-0 flex-1 rounded-sm border border-border/60 bg-background/60 px-2 font-mono text-[11px] text-muted-foreground outline-none focus:border-primary/40"
          />
          <button
            type="button"
            onClick={copy}
            aria-label="Copy public link"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-border/70 px-2.5 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[12px] leading-snug text-muted-foreground/60">
          {reading?.share_id
            ? "The link is switched off. Anyone who opens it sees that the reading isn't public."
            : "Create a read-only link anyone can open without signing in."}
        </p>
      )}

      {error ? <p className="mt-2 font-mono text-[11px] text-destructive">{error}</p> : null}
    </div>
  );
}
