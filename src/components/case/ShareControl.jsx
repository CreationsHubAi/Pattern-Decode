import React, { useState } from "react";
import { Check, Copy, Globe, Loader2, Lock, Share2 } from "lucide-react";
import { isShared, publishCase, shareUrl, unpublishCase } from "@/lib/share";

// Owner controls for the public link. A case is private until its owner publishes it.
export default function ShareControl({ record, onChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const shared = isShared(record);
  const url = record?.share_id ? shareUrl(record.share_id) : "";

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      onChange(await action(record));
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
    <div className="relative">
      <button type="button" className="btn btn-primary" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Share2 className="h-4 w-4" aria-hidden="true" /> Share proof
      </button>
      {open ? (
        <div className="panel absolute left-0 top-full z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] p-4 shadow-[0_8px_24px_hsl(var(--foreground)/0.16)] sm:left-auto sm:right-0">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {shared ? <Globe className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
              {shared ? "Public link is on" : "Private"}
            </span>
            {shared ? (
              <button type="button" onClick={() => run(unpublishCase)} disabled={busy} className="btn btn-quiet">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                Unpublish
              </button>
            ) : (
              <button type="button" onClick={() => run(publishCase)} disabled={busy} className="btn btn-sticker">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {record?.share_id ? "Publish again" : "Create public link"}
              </button>
            )}
          </div>
          {shared ? (
            <div className="mt-3 flex items-center gap-2">
              <input
                readOnly
                value={url}
                aria-label="Public link"
                onFocus={(event) => event.target.select()}
                className="field h-10 min-w-0 flex-1 text-[13.5px]"
              />
              <button type="button" onClick={copy} className="btn">
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          ) : (
            <p className="mt-2 text-[13.5px] text-muted-foreground">
              {record?.share_id
                ? "The link is switched off. Anyone who opens it sees that the case isn't public."
                : "Only you can see this case. Publishing creates a read-only link anyone can open, footage included."}
            </p>
          )}
          {shared ? <p className="mt-2 text-[13px] text-muted-foreground">Anyone with the link can read it. Search engines are asked not to list it.</p> : null}
          {error ? <p role="alert" className="mt-2 text-[13.5px] font-medium text-destructive">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
