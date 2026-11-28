import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import ReadingBody from "@/components/reading/ReadingBody";
import ShareControl from "@/components/reading/ShareControl";
import ExportControls from "@/components/reading/ExportControls";
import ReportPrint from "@/components/reading/ReportPrint";
import { DOMAIN_LABEL } from "@/lib/domains";
import { mediaLabel, nodeMedia } from "@/lib/mediaTypes";

export default function ReadingDetail() {
  const { id } = useParams();
  const [reading, setReading] = useState(null);
  const [status, setStatus] = useState("loading");
  const [media, setMedia] = useState("all");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    base44.entities.Reading.get(id)
      .then((record) => {
        if (!alive) return;
        setReading(record);
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (status !== "missing") return undefined;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [status]);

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
        <SiteHeader />
        <div className="mx-auto max-w-xl px-6 py-28 text-center">
          <h1 className="font-heading text-3xl">This reading is not in the archive</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            It may have been removed, or the link may be incomplete.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 label-xs text-primary hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the library
          </Link>
        </div>
      </div>
    );
  }

  const nodes = reading.nodes || [];
  const edges = reading.edges || [];
  const visibleCount = media === "all" ? nodes.length : nodes.filter((node) => nodeMedia(node) === media).length;

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <SiteHeader
          right={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-sm border border-border/70 px-3 py-2 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> New reading
            </Link>
          }
        />

        <main className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-8">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
            <div className="min-w-0">
              <h1 className="font-heading text-3xl leading-tight sm:text-4xl">{reading.query}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="label-xs text-primary/70">
                  {DOMAIN_LABEL[reading.domain] || "All media"}
                </span>
                <span className="label-xs text-muted-foreground/50">
                  {media === "all"
                    ? `${nodes.length} nodes · ${edges.length} links`
                    : `${visibleCount} of ${nodes.length} · ${mediaLabel(media)}`}
                </span>
                {reading.created_date ? (
                  <span className="label-xs text-muted-foreground/40">
                    {formatDistanceToNow(new Date(reading.created_date), { addSuffix: true })}
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                <ExportControls reading={reading} />
              </div>
            </div>
            <ShareControl
              reading={reading}
              onChange={(patch) => setReading((current) => ({ ...current, ...patch }))}
            />
          </div>

          <ReadingBody reading={reading} onMediaChange={setMedia} />
        </main>
      </div>

      <ReportPrint reading={reading} />
    </div>
  );
}
