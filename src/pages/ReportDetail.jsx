import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import PatternTable from "@/components/report/PatternTable";
import FactsList from "@/components/report/FactsList";
import NumbersFound from "@/components/report/NumbersFound";
import RerunControls from "@/components/report/RerunControls";
import { runEngine } from "@/lib/patternReport";

const TABS = [
  { key: "evidence", label: "Evidence table" },
  { key: "facts", label: "Facts & sources" },
  { key: "numbers", label: "Numbers found" },
  { key: "method", label: "How verdicts work" },
];

function Stat({ value, label, tone = "" }) {
  return (
    <div className="rounded-md border border-border/60 px-4 py-3">
      <div className={`font-heading text-3xl leading-none ${tone}`}>{value}</div>
      <div className="label-xs mt-2 text-muted-foreground/60">{label}</div>
    </div>
  );
}

function Method({ stats }) {
  return (
    <div className="max-w-3xl space-y-4 text-[13.5px] leading-relaxed text-muted-foreground">
      <p>
        Every match the engine finds gets three yes-or-no checks. It is marked{" "}
        <span className="font-mono text-emerald-300">PATTERN CONFIRMED</span> only when all three pass.
      </p>
      <ol className="list-decimal space-y-3 pl-5">
        <li>
          <span className="text-foreground/90">Facts.</span> Every date, name or figure in the match is
          verified: backed by a reference or official source, or by two independent news outlets whose
          pages exist. Unverified and conflicting facts are shown but never confirm anything.
        </li>
        <li>
          <span className="text-foreground/90">Math.</span> The arithmetic is exact. A span counts as 33
          years only if it is 33 years to the day. Every result shows its working.
        </li>
        <li>
          <span className="text-foreground/90">Chance.</span> The engine re-runs the same search{" "}
          {stats?.iterations?.toLocaleString() || "2,000"} times on random data of the same shape: the same
          years with random days, random letters in names of the same length, random figures with the same
          number of digits. If random data produces as many matches 1 time in 20 or more often, the match
          fails. Because a search tries many kinds of match at once ({stats?.groups_tested || "several"} in
          this report), the bar is raised to account for that.
        </li>
      </ol>
      <p>
        A reported figure that equals the number you searched (47 deaths, when you searched 47) is
        assumed to be the reason you searched it, so it never counts on its own.
      </p>
      <p>
        The chance check cannot know why you chose your numbers. If you picked a number after spotting it
        in the dates, the check will be too generous, so treat that kind of confirmation with care.
      </p>
      <p className="font-mono text-[11px] text-muted-foreground/50">
        Engine {stats ? `seed ${stats.seed} · ${stats.iterations} runs · threshold ${stats.threshold}` : ""}. The
        same facts and numbers always give the same report.
      </p>
    </div>
  );
}

export default function ReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState("loading");
  const [tab, setTab] = useState("evidence");
  const [rerunning, setRerunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    base44.entities.Report.get(id)
      .then((record) => {
        if (!alive) return;
        setReport(record);
        setStatus("ready");
        if (!record.targets?.length) setTab("numbers");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const rerun = async ({ targets, ciphers }) => {
    setRerunning(true);
    setError("");
    try {
      const results = await runEngine({ facts: report.facts || [], targets, ciphers });
      await base44.entities.Report.update(report.id, results);
      setReport((current) => ({ ...current, ...results }));
      setTab(targets.length ? "evidence" : "numbers");
    } catch (err) {
      setError(err?.message || "Re-run failed.");
    } finally {
      setRerunning(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (status === "missing" || !report) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-xl px-6 py-28 text-center">
          <h1 className="font-heading text-3xl">This report is not in your library</h1>
          <Link to="/" className="mt-8 inline-flex items-center gap-2 label-xs text-primary hover:opacity-80">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
        </div>
      </div>
    );
  }

  const facts = report.facts || [];
  const patterns = report.patterns || [];
  const confirmed = patterns.filter((p) => p.verdict === "confirmed").length;
  const verifiedCount = facts.filter((f) => f.status === "verified").length;
  const hasTargets = Boolean(report.targets?.length);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-[1100px] px-5 pb-20 pt-8 lg:px-8">
        <Link to="/" className="inline-flex items-center gap-2 label-xs text-muted-foreground/70 hover:text-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> All reports
        </Link>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 label-xs text-muted-foreground/55">
          {report.subject ? <span className="text-primary/75">{report.subject}</span> : null}
          {report.created_date ? <span>{format(new Date(report.created_date), "d MMM yyyy, HH:mm")}</span> : null}
          <span>Private</span>
        </div>
        <h1 className="mt-2 font-heading text-4xl font-light leading-tight sm:text-5xl">{report.query}</h1>
        {report.scope_note ? (
          <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-muted-foreground">{report.scope_note}</p>
        ) : null}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            value={hasTargets ? confirmed : "—"}
            label={hasTargets ? "Patterns confirmed" : "No numbers tested"}
            tone={confirmed ? "text-emerald-300" : ""}
          />
          <Stat value={hasTargets ? patterns.length - confirmed : "—"} label="Not confirmed" />
          <Stat value={`${verifiedCount}/${facts.length}`} label="Facts verified" />
          <Stat value={hasTargets ? report.targets.join(", ") : "—"} label="Numbers tested" tone="font-mono text-2xl" />
        </div>

        <div className="mt-6">
          <RerunControls key={report.id + (report.targets || []).join()} report={report} busy={rerunning} onRerun={rerun} />
          {error ? <p className="mt-2 font-mono text-[11px] text-destructive">{error}</p> : null}
        </div>

        <nav className="mt-10 flex gap-1 overflow-x-auto border-b border-border/60" aria-label="Report sections">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`shrink-0 border-b-2 px-3 py-2.5 label-xs transition-colors ${
                tab === item.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground/70 hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <section className="mt-6">
          {tab === "evidence" ? (
            hasTargets ? (
              <PatternTable patterns={patterns} facts={facts} groups={report.groups} stats={report.stats} />
            ) : (
              <p className="py-6 text-sm text-muted-foreground">
                No numbers were named for this report. Add numbers above and re-run to test them.
              </p>
            )
          ) : null}
          {tab === "facts" ? <FactsList facts={facts} /> : null}
          {tab === "numbers" ? <NumbersFound facts={facts} ciphers={report.ciphers} /> : null}
          {tab === "method" ? <Method stats={report.stats} /> : null}
        </section>

        <footer className="mt-16 border-t border-border/60 pt-6">
          <p className="max-w-2xl font-mono text-[10.5px] leading-relaxed tracking-wide text-muted-foreground/45">
            This report tests numbers and dates, nothing more. A confirmed pattern means the facts are
            sourced, the arithmetic is exact and random data rarely does the same. It says nothing about
            anyone&apos;s beliefs, membership, intent or conduct.
          </p>
        </footer>
      </main>
    </div>
  );
}
