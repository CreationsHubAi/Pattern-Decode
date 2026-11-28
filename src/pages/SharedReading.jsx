import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Loader2, Lock } from "lucide-react";
import { format } from "date-fns";
import SiteHeader from "@/components/SiteHeader";
import ReadingBody from "@/components/reading/ReadingBody";
import VerdictCard from "@/components/reading/VerdictCard";
import ExportControls from "@/components/reading/ExportControls";
import ReportPrint from "@/components/reading/ReportPrint";
import { DOMAIN_LABEL } from "@/lib/domains";
import { CONFIDENCE_LABEL, DISCLAIMER } from "@/lib/report";
import { addNoIndex, fetchSharedReading } from "@/lib/share";

// /r/:shareId — the public, read-only reading. Anyone with the link can open it, signed in or
// not. The verdict, confidence and disclaimer sit above the map so a reader meets the conclusion
// and its limits before the evidence.
export default function SharedReading() {
  const { shareId } = useParams();
  const [reading, setReading] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => addNoIndex(), []);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    fetchSharedReading(shareId)
      .then((record) => {
        if (!alive) return;
        setReading(record);
        setStatus(record ? "ready" : "missing");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [shareId]);

  useEffect(() => {
    if (status !== "ready" || !reading?.query) return undefined;
    const previous = document.title;
    document.title = `${reading.query} · PatternDecoder`;
    return () => {
      document.title = previous;
    };
  }, [status, reading]);

  const header = (
    <SiteHeader
      right={
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-sm border border-border/70 px-3 py-2 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          Decode your own <ArrowRight className="h-3 w-3" />
        </Link>
      }
    />
  );

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (status === "missing" || !reading) {
    return (
      <div className="min-h-screen">
        {header}
        <div className="mx-auto max-w-xl px-6 py-28 text-center">
          <Lock className="mx-auto h-5 w-5 text-muted-foreground/50" />
          <h1 className="mt-4 font-heading text-3xl">This reading isn't public</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Its owner may have unpublished it, or the link may be incomplete.
          </p>
        </div>
      </div>
    );
  }

  const nodes = reading.nodes || [];
  const edges = reading.edges || [];

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        {header}
        <main className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-8">
          <div className="label-xs text-primary/70">Shared reading · read only</div>
          <h1 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl">{reading.query}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="label-xs text-primary/70">{DOMAIN_LABEL[reading.domain] || "All media"}</span>
            <span className="label-xs text-muted-foreground/50">
              {nodes.length} nodes · {edges.length} links
            </span>
            {reading.created_date ? (
              <span className="label-xs text-muted-foreground/40">
                {format(new Date(reading.created_date), "d MMM yyyy")}
              </span>
            ) : null}
          </div>

          <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <VerdictCard verdict={reading.verdict} />
            </div>
            <div className="rounded-md border border-border/60 bg-card/40 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="label-xs text-muted-foreground/55">The reading</span>
                <span className="label-xs text-primary/70">
                  {CONFIDENCE_LABEL[reading.confidence] || CONFIDENCE_LABEL.moderate}
                </span>
              </div>
              {reading.thesis ? (
                <p className="mt-3 font-heading text-xl leading-snug text-foreground">{reading.thesis}</p>
              ) : null}
              <p className="mt-4 font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/55">
                {DISCLAIMER}
              </p>
            </div>
          </section>

          <div className="mt-5">
            <ExportControls reading={reading} />
          </div>

          <ReadingBody reading={reading} showVerdictInRail={false} />
        </main>
      </div>

      <ReportPrint reading={reading} />
    </div>
  );
}
