import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import SearchConsole from "@/components/home/SearchConsole";
import ReadingCard from "@/components/home/ReadingCard";
import MapPreview from "@/components/map/MapPreview";
import { DOMAIN_LABEL } from "@/lib/domains";
import { TRAIL_ORDER, trailColor, trailMeta } from "@/lib/trails";
import { verdictMeta } from "@/lib/verdict";
import { shareFields } from "@/lib/share";

function LatestPreview({ reading, loading }) {
  if (loading) {
    return <div className="h-full min-h-[320px] animate-pulse rounded-md border border-border/50 bg-card/30" />;
  }

  if (!reading?.nodes?.length) {
    return (
      <div className="map-field flex h-full min-h-[320px] flex-col items-center justify-center rounded-md border border-dashed border-border/70 px-8 text-center">
        <div className="label-xs text-muted-foreground/55">Your latest reading appears here</div>
        <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted-foreground/60">
          Decode a pattern and its map lands here: documented lineage, visual comparisons and
          context, each on its own trail.
        </p>
      </div>
    );
  }

  const verdict = verdictMeta(reading.verdict?.level);
  return (
    <Link
      to={`/reading/${reading.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-border/70 bg-card/30 transition-colors hover:border-primary/40"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
        <span className="label-xs text-muted-foreground/60">Latest reading</span>
        <span className="label-xs text-muted-foreground/40">
          {reading.created_date ? formatDistanceToNow(new Date(reading.created_date), { addSuffix: true }) : ""}
        </span>
      </div>
      <div className="map-field relative flex flex-1 items-center">
        <MapPreview nodes={reading.nodes} edges={reading.edges || []} className="h-auto w-full" />
        <div className="absolute bottom-3 left-4 flex flex-wrap gap-x-3 gap-y-1">
          {TRAIL_ORDER.map((key) => (
            <span key={key} className="label-xs" style={{ color: trailColor(key) }}>
              {trailMeta(key).short}
            </span>
          ))}
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="label-xs text-primary/70">{DOMAIN_LABEL[reading.domain] || "All media"}</span>
          {verdict ? <span className={`label-xs ${verdict.className}`}>{verdict.label}</span> : null}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <h2 className="font-heading text-xl leading-snug transition-colors group-hover:text-primary">
            {reading.query}
          </h2>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary" />
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [readings, setReadings] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    base44.entities.Reading.filter({}, { sort: "-created_date", limit: 9 })
      .then((page) => {
        if (alive) setReadings(page.items || []);
      })
      .finally(() => {
        if (alive) setLoadingList(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleDecode = async (query, domain) => {
    setBusy(true);
    setError("");
    try {
      const response = await base44.functions.invoke("decodePattern", { query, domain });
      if (response.data?.error) throw new Error(response.data.error);
      const analysis = response.data.analysis;
      const created = await base44.entities.Reading.create({
        ...analysis,
        query,
        domain,
        node_count: analysis.nodes.length,
        ...shareFields(),
      });
      navigate(`/reading/${created.id}`);
    } catch (err) {
      setError(
        err?.response?.data?.error || err?.message || "That pattern could not be decoded."
      );
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="veil">
        <section className="mx-auto grid max-w-[1440px] gap-10 px-5 pb-14 pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:px-8 lg:pt-20">
          <div className="min-w-0">
            <div className="label-xs text-primary/70">Decode · Trace · Read</div>
            <h1 className="mt-5 font-heading text-[40px] font-light leading-[1.05] tracking-tight sm:text-6xl">
              Every pattern leaves
              <br />
              <span className="italic text-primary/90">a constellation.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Name a motif and get an evidence map you can cite: the cited, dated lineage of each
              mark, a feature-by-feature comparison of the branding, and a stated verdict on how
              close it really comes.
            </p>

            <div className="mt-8">
              <SearchConsole busy={busy} onDecode={handleDecode} />
              {error ? (
                <p className="mt-4 font-mono text-[11px] tracking-wider text-destructive">{error}</p>
              ) : null}
            </div>
          </div>

          <div className="min-h-[320px] lg:min-h-[460px]">
            <LatestPreview reading={readings[0]} loading={loadingList} />
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-heading text-2xl">Archive</h2>
              <span className="label-xs text-muted-foreground/45">
                {readings.length ? `${readings.length} maps` : "none yet"}
              </span>
            </div>

            {loadingList ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-[168px] animate-pulse rounded-md border border-border/50 bg-card/30"
                  />
                ))}
              </div>
            ) : readings.length ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {readings.map((reading) => (
                  <ReadingCard
                    key={reading.id}
                    reading={reading}
                    onOpen={(id) => navigate(`/reading/${id}`)}
                  />
                ))}
              </div>
            ) : (
              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground/60">
                No maps yet. Decode your first pattern above and it will be kept here.
              </p>
            )}
          </div>
        </section>

        <footer className="border-t border-border/60">
          <div className="mx-auto max-w-[1440px] px-5 py-8 lg:px-8">
            <p className="max-w-2xl font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/40">
              PatternDecoder reads culture, not intent. Every map separates what is observed from
              what is inferred, and marks how firmly each link holds.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
