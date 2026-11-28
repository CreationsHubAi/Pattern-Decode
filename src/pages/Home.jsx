import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import SearchConsole from "@/components/home/SearchConsole";
import ReadingCard from "@/components/home/ReadingCard";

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
        <section className="mx-auto max-w-[1440px] px-5 pb-14 pt-16 lg:px-8 lg:pt-24">
          <div className="max-w-3xl">
            <div className="label-xs text-primary/70">Decode · Trace · Read</div>
            <h1 className="mt-5 font-heading text-[42px] font-light leading-[1.05] tracking-tight sm:text-6xl lg:text-[68px]">
              Every pattern leaves
              <br />
              <span className="italic text-primary/90">a constellation.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Name a motif — an agenda, an archetype, a symbol — and see the figures, works,
              institutions and branding it moves through. Two trails run side by side: the
              documented origins of each mark, cited and dated, and a feature-by-feature
              comparison of logos, mascots and packaging against the pattern's iconography —
              then read as a stated conclusion.
            </p>
          </div>

          <div className="mt-10 max-w-3xl">
            <SearchConsole busy={busy} onDecode={handleDecode} />
            {error ? (
              <p className="mt-4 font-mono text-[11px] tracking-wider text-destructive">{error}</p>
            ) : null}
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-heading text-2xl">Your readings</h2>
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