import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import SearchConsole from "@/components/case/SearchConsole";
import CaseCard from "@/components/case/CaseCard";
import GradeBadge from "@/components/case/GradeBadge";
import { GRADE_ORDER, gradeCounts, gradeMeta } from "@/lib/grades";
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
      <SiteHeader showNew={false} />
      <main className="mx-auto grid max-w-[1440px] items-start gap-5 px-4 pb-16 pt-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-6">
        <div className="grid min-w-0 gap-5">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">Check a suspicion against the documents</h1>
            <p className="mt-1.5 max-w-[70ch] text-muted-foreground">
              The original records and the official account are found and quoted against each other.
              Every claim gets its own grade, and you get a case you can share as proof.
            </p>
          </div>

          <div>
            <SearchConsole busy={busy} onInvestigate={investigate} />
            {error ? (
              <p role="alert" className="mt-3 rounded border border-destructive bg-card px-3 py-2 text-[14.5px] font-medium text-destructive">{error}</p>
            ) : null}
          </div>

          <section className="panel overflow-hidden">
            <div className="flex items-baseline justify-between gap-4 border-b border-border bg-secondary px-4 py-3 sm:px-5">
              <h2 className="text-lg font-bold">Your cases</h2>
              <span className="label-xs text-muted-foreground">{cases.length ? `${cases.length} saved` : ""}</span>
            </div>
            {loadingList ? (
              <div className="grid gap-px bg-border">
                {[0, 1].map((key) => (
                  <div key={key} className="h-24 animate-pulse bg-card" />
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {cases.map((record) => (
                  <li key={record.id}>
                    <CaseCard record={record} to={`/case/${record.id}`} />
                  </li>
                ))}
                {!cases.length ? (
                  <li className="px-4 py-4 text-muted-foreground sm:px-5">
                    Nothing saved yet. Your first investigation is kept here, private to you until you publish it.
                  </li>
                ) : null}
                <li>
                  <CaseCard record={SAMPLE_CASE} to="/example" tag="Worked example" />
                </li>
              </ul>
            )}
          </section>
        </div>

        <aside className="panel p-4 sm:p-5">
          <h2 className="text-lg font-bold">How claims are graded</h2>
          <dl className="mt-3 grid gap-4">
            {GRADE_ORDER.map((grade) => (
              <div key={grade}>
                <dt><GradeBadge grade={grade} /></dt>
                <dd className="mt-1.5 text-[14.5px] text-muted-foreground">{gradeMeta(grade).blurb}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-border pt-4 text-[14.5px]">
            The grade is set by rule, not by how convincing a claim sounds. Opinion pieces and
            social posts never count towards one.
          </p>
          <p className="mt-3 text-[13.5px] text-muted-foreground">{DISCLAIMER}</p>
        </aside>
      </main>
    </div>
  );
}
