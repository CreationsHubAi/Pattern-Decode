import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import SearchConsole from "@/components/case/SearchConsole";
import CaseCard from "@/components/case/CaseCard";
import { GRADE_ORDER, gradeColor, gradeCounts, gradeMeta } from "@/lib/grades";
import { DISCLAIMER } from "@/lib/report";
import { SAMPLE_CASE } from "@/lib/sampleCase";

export default function Home() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    base44.entities.Investigation.filter({}, { sort: "-created_date", limit: 12 })
      .then((page) => {
        if (alive) setCases(Array.isArray(page) ? page : page?.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadingList(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const investigate = async (query, lens, documents) => {
    setBusy(true);
    setError("");
    try {
      const response = await base44.functions.invoke("investigate", { query, lens, documents });
      if (response.data?.error) throw new Error(response.data.error);
      const investigation = response.data.investigation;
      const created = await base44.entities.Investigation.create({
        ...investigation,
        query,
        lens,
        grade_counts: gradeCounts(investigation.claims),
        is_public: false,
      });
      navigate(`/case/${created.id}`);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "The investigation could not be completed.");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="veil">
        <section className="mx-auto grid max-w-[1440px] gap-10 px-5 pb-14 pt-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14 lg:px-8 lg:pt-20">
          <div className="min-w-0">
            <div className="label-xs text-primary/70">Search · Compare · Grade</div>
            <h1 className="mt-5 font-heading text-[40px] font-light leading-[1.05] tracking-tight sm:text-6xl">
              Put the documents
              <br />
              <span className="italic text-primary/90">side by side.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Name what you suspect. The original records and the official account are found,
              quoted against each other, and every claim is graded on its own: verified, up for
              debate, or speculation. Places go on a world map; footage is listed with how far its
              origin has been confirmed.
            </p>
            <div className="mt-8">
              <SearchConsole busy={busy} onInvestigate={investigate} />
              {error ? (
                <p role="alert" className="mt-4 font-mono text-[11px] leading-relaxed tracking-wider text-destructive">{error}</p>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <div className="rounded-md border border-border/60 bg-card/30 p-5">
              <div className="label-xs text-muted-foreground/55">How claims are graded</div>
              <ul className="mt-4 space-y-4">
                {GRADE_ORDER.map((grade) => (
                  <li key={grade} className="border-l-2 pl-3" style={{ borderColor: gradeColor(grade) }}>
                    <div className="label-xs" style={{ color: gradeColor(grade) }}>{gradeMeta(grade).label}</div>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{gradeMeta(grade).blurb}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground/70">
                The grade is set by rule, not by how convincing a claim sounds. Opinion pieces and
                social posts never count towards one.
              </p>
            </div>
            <div>
              <CaseCard record={SAMPLE_CASE} to="/example" tag="Worked example" />
            </div>
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-heading text-2xl">Your cases</h2>
              <span className="label-xs text-muted-foreground/45">
                {cases.length ? `${cases.length} saved` : "none yet"}
              </span>
            </div>
            {loadingList ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="h-[168px] animate-pulse rounded-md border border-border/50 bg-card/30" />
                ))}
              </div>
            ) : cases.length ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cases.map((record) => (
                  <CaseCard key={record.id} record={record} to={`/case/${record.id}`} />
                ))}
              </div>
            ) : (
              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground/60">
                No cases yet. Run your first investigation above and it is kept here, private to you
                until you choose to publish it.
              </p>
            )}
          </div>
        </section>

        <footer className="border-t border-border/60">
          <div className="mx-auto max-w-[1440px] px-5 py-8 lg:px-8">
            <p className="max-w-2xl font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/40">{DISCLAIMER}</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
