import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Hash, Network, PlusCircle, Scale, X } from "lucide-react";
import { useStored } from "@/lib/theme";

const STEPS = [
  { icon: Network, eyebrow: "Step 1 · The map", title: "See how it all connects", text: "The theory sits at the top, the claims it makes below it, and under each claim the sources that back it or dispute it. Hover a card to trace its evidence. Click one to open it. Switch to the connection web or the sunburst for other views." },
  { icon: Scale, eyebrow: "Step 2 · Where things stand", title: "No final verdict", text: "Each claim is Established, Conflicted, Rejected or a Lead, worked out by rule from its sources. A standing moves whenever a source is added, so a lead today can be established tomorrow." },
  { icon: Hash, eyebrow: "Step 3 · Patterns", title: "Numbers and symbols", text: "The Patterns tab runs gematria and date numerology across the names and dates, and lets you test your own phrases. It is a separate layer: patterns never change where a claim stands." },
  { icon: PlusCircle, eyebrow: "Step 4 · Yours to add to", title: "Add what you find, then write it up", text: "Add a link, a scan or a photograph from the Contribute tab and the whole topic updates. When you are ready, build a report page or a video pack from the Reports tab." },
];

// A short welcome, shown once per browser.
export default function Tour() {
  const [done, setDone] = useStored("truth_tour_done", false);
  const [step, setStep] = useState(0);
  const item = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <AnimatePresence>
      {!done ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Welcome to Truth">
          <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 28 }} className="w-full max-w-lg overflow-hidden rounded-3xl bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border p-6">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{item.eyebrow}</div>
                <h2 className="mt-1 text-xl font-semibold">{item.title}</h2>
              </div>
              <button type="button" onClick={() => setDone(true)} className="-mr-2 -mt-2 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="flex gap-4 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><item.icon className="h-5 w-5" aria-hidden="true" /></span>
              <p className="text-[15px] leading-relaxed">{item.text}</p>
            </motion.div>
            <div className="flex items-center gap-3 bg-muted/40 px-6 py-4">
              <div className="flex gap-1.5" aria-hidden="true">
                {STEPS.map((_, index) => <span key={index} className={`h-1.5 rounded-full transition-all ${index === step ? "w-6 bg-primary" : "w-1.5 bg-border"}`} />)}
              </div>
              <span className="text-xs text-muted-foreground">{step + 1} of {STEPS.length}</span>
              <button type="button" onClick={() => setDone(true)} className="ml-auto text-sm font-medium text-muted-foreground hover:text-foreground">Skip</button>
              <button type="button" onClick={() => (last ? setDone(true) : setStep(step + 1))} className="btn h-9">{last ? "Start exploring" : "Next"} <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
