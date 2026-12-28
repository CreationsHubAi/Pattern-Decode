import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, Layers, X } from "lucide-react";
import { DigLines, Spinner } from "@/components/Bits";
import { digDeeper } from "@/lib/topicApi";

const TEXT = {
  plan: "Working out which parts of the subject have not been covered yet…",
  gather: "Searching each part on its own…",
  check: "Opening the new pages and checking each quotation…",
  weigh: "Reading the new sources and adding the claims, people and dates they record…",
  sum: "Rewriting where the theory stands…",
};

// One investigation covers a theory in a single pass. This runs another round: it finds the parts
// not yet covered, searches each one, and adds what the new sources record. It can be run again
// and again; nothing already in the topic is renumbered or removed.
export default function DigDeeper({ topic, onTopic }) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const running = Boolean(progress) && !result && !error;

  const run = async () => {
    setOpen(true);
    setError("");
    setResult(null);
    setProgress({ stage: "plan" });
    try {
      const out = await digDeeper(topic.id, (next) => setProgress((current) => ({ ...current, ...next })));
      onTopic(out.topic);
      setResult(out.added);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <button type="button" onClick={running ? () => setOpen(true) : run} className="pill shrink-0" title="Search the parts of this subject that have not been covered yet">
        {running ? <Spinner /> : <Layers className="h-4 w-4" aria-hidden="true" />} <span className="hidden sm:inline">{running ? "Digging…" : "Dig deeper"}</span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Dig deeper" onClick={() => setOpen(false)}>
            <motion.div initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97 }} onClick={(event) => event.stopPropagation()} className="w-full max-w-xl rounded-2xl bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-semibold">Digging deeper</h2>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">Each round searches up to eight parts of the subject that are not covered yet and adds what their sources record.</p>
                </div>
                <button type="button" onClick={() => setOpen(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label="Close"><X className="h-5 w-5" /></button>
              </div>

              {error ? (
                <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" /> <span>{error}</span>
                </div>
              ) : result ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-st-established/30 bg-st-established/10 p-3.5 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-st-established" aria-hidden="true" />
                  <span>Added {result.sources} sources, {result.claims} claims and {result.events} dated events. The topic now holds {(topic.sources || []).length} sources and {(topic.claims || []).length} claims.</span>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2.5 text-sm font-medium">
                  <Spinner className="text-primary" /> {TEXT[progress?.stage] || TEXT.plan}
                </div>
              )}

              <DigLines lines={progress?.lines} />
              {progress?.checked && !result ? <p className="mt-3 text-xs text-muted-foreground">{progress.checked.kept} of {progress.checked.total} new pages opened so far, {progress.checked.confirmed} quotations confirmed.</p> : null}

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">{running ? "A round takes two to three minutes. You can close this and keep reading." : ""}</p>
                {!running ? <button type="button" onClick={run} className="btn shrink-0">{result ? "Dig another round" : "Try again"}</button> : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
