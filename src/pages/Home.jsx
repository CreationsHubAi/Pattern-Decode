import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import SearchConsole from "@/components/home/SearchConsole";
import ReadingCard from "@/components/home/ReadingCard";
import { runEngine } from "@/lib/patternReport";

function ReportRow({ report }) {
  const confirmed = report.confirmed_count || 0;
  const total = report.pattern_count || 0;
  return (
    <Link
      to={`/report/${report.id}`}
      className="group flex items-center justify-between gap-4 border-b border-border/50 py-4 transition-colors hover:border-primary/40"
    >
      <div className="min-w-0">
        <div className="truncate font-heading text-xl leading-snug transition-colors group-hover:text-primary">
          {report.query}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 label-xs text-muted-foreground/50">
          <span>{report.targets?.length ? `Tested ${report.targets.join(", ")}` : "Numbers found"}</span>
          <span>{report.facts?.length || 0} facts</span>
          {report.created_date ? (
            <span>{formatDistanceToNow(new Date(report.created_date), { addSuffix: true })}</span>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        {report.targets?.length ? (
          <span className={`label-xs ${confirmed ? "text-emerald-400/90" : "text-muted-foreground/60"}`}>
            {confirmed} of {total} confirmed
          </span>
        ) : null}
        <ArrowRight className="h-4 w-4 text-muted-foreground/50 transition-colors group-hover:text-primary" />
      </div>
    </Link>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      base44.entities.Report.filter({}, { sort: "-created_date", limit: 20 }),
      base44.entities.Reading.filter({}, { sort: "-created_date", limit: 9 }),
    ])
      .then(([reportPage, readingPage]) => {
        if (!alive) return;
        if (reportPage.status === "fulfilled") setReports(reportPage.value.items || []);
        if (readingPage.status === "fulfilled") setReadings(readingPage.value.items || []);
      })
      .finally(() => {
        if (alive) setLoadingList(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleSearch = async ({ query, targets, ciphers }) => {
    setBusy(true);
    setError("");
    try {
      setStage("Gathering facts and checking their sources (30 to 90 seconds)…");
      const response = await base44.functions.invoke("gatherFacts", { query });
      if (response.data?.error) throw new Error(response.data.error);
      const gathered = response.data;

      setStage(`Testing ${gathered.facts.length} facts, then running the chance check…`);
      const results = await runEngine({ facts: gathered.facts, targets, ciphers });

      const created = await base44.entities.Report.create({
        query,
        subject: gathered.subject,
        subject_type: gathered.subject_type,
        scope_note: gathered.scope_note,
        facts: gathered.facts,
        gathered_at: gathered.gathered_at,
        is_public: false,
        ...results,
      });
      navigate(`/report/${created.id}`);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "That search could not be completed.");
      setBusy(false);
      setStage("");
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="veil">
        <section className="mx-auto max-w-[1100px] px-5 pb-14 pt-12 lg:px-8 lg:pt-20">
          <div className="label-xs text-primary/70">Gather · Test · Verdict</div>
          <h1 className="mt-5 font-heading text-[40px] font-light leading-[1.05] tracking-tight sm:text-6xl">
            Is it a pattern,
            <br />
            <span className="italic text-primary/90">or is it chance?</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Ask about a person, an event, a date or a number. The engine collects sourced facts,
            tests exact date spans, name ciphers, date numbers and calendar days against the numbers
            you name, then gives every match a yes-or-no verdict: sourced, exact, and beyond what
            random data would produce.
          </p>

          <div className="mt-8">
            <SearchConsole busy={busy} stage={stage} onSearch={handleSearch} />
            {error ? (
              <p className="mt-4 font-mono text-[11px] tracking-wider text-destructive">{error}</p>
            ) : null}
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-heading text-2xl">Your reports</h2>
              <span className="label-xs text-muted-foreground/45">Private</span>
            </div>
            {loadingList ? (
              <div className="mt-6 space-y-3">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="h-14 animate-pulse rounded-md bg-card/30" />
                ))}
              </div>
            ) : reports.length ? (
              <div className="mt-4">
                {reports.map((report) => (
                  <ReportRow key={report.id} report={report} />
                ))}
              </div>
            ) : (
              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground/60">
                No reports yet. Run a search above and it will be kept here.
              </p>
            )}
          </div>
        </section>

        {readings.length ? (
          <section className="border-t border-border/60">
            <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-heading text-2xl text-muted-foreground">Archive: symbol readings</h2>
                <span className="label-xs text-muted-foreground/45">Read-only</span>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {readings.map((reading) => (
                  <ReadingCard key={reading.id} reading={reading} onOpen={(id) => navigate(`/reading/${id}`)} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <footer className="border-t border-border/60">
          <div className="mx-auto max-w-[1100px] px-5 py-8 lg:px-8">
            <p className="max-w-2xl font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/40">
              Reports test numbers and dates, nothing more. A confirmed pattern says the dates are
              sourced, the arithmetic is exact and random data rarely does the same. It says nothing
              about anyone&apos;s beliefs, membership, intent or conduct.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
