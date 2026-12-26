import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Link2, PenLine, Printer } from "lucide-react";
import TopBar from "@/components/shell/TopBar";
import { Empty, Spinner } from "@/components/Bits";
import { BlockView, SourceList } from "@/components/ReportBlocks";
import { useAuth } from "@/lib/AuthContext";
import { citations } from "@/lib/reportModel";
import { loadReport } from "@/lib/topicApi";

// A published report: a public page anyone can read, with its sources numbered at the end.
export default function ReportView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [report, setReport] = useState(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    loadReport(id).then((found) => alive && setReport(found)).catch(() => alive && setReport(null));
    return () => {
      alive = false;
    };
  }, [id]);

  const cited = useMemo(() => citations(report?.blocks), [report]);
  useEffect(() => {
    if (report?.title) document.title = `${report.title} · Truth`;
  }, [report]);

  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
        {report === undefined ? (
          <div className="flex justify-center pt-16 text-muted-foreground"><Spinner className="h-5 w-5" /></div>
        ) : !report ? (
          <Empty title="This report is not public">It may be a draft, or it may have been removed by its author.</Empty>
        ) : (
          <article>
            <div className="no-print flex flex-wrap items-center gap-2">
              <Link to={`/t/${report.topic_slug}`} className="pill pill-soft">Explore the topic behind this report</Link>
              <button type="button" onClick={copy} className="pill">{copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} {copied ? "Link copied" : "Copy link"}</button>
              <button type="button" onClick={() => window.print()} className="pill"><Printer className="h-4 w-4" aria-hidden="true" /> Print or save as PDF</button>
              {user?.id && user.id === report.created_by_id ? <Link to={`/report/${report.id}/edit`} className="pill"><PenLine className="h-4 w-4" aria-hidden="true" /> Edit</Link> : null}
            </div>
            {report.status !== "published" ? <p className="mt-4 rounded-xl border border-st-conflicted/30 bg-st-conflicted/10 p-3 text-sm">This is a draft. Only you can see it until you publish it.</p> : null}
            <h1 className="mt-8 text-4xl font-semibold leading-tight tracking-tight">{report.title}</h1>
            {report.subtitle ? <p className="mt-3 text-xl leading-relaxed text-muted-foreground">{report.subtitle}</p> : null}
            <p className="mt-4 text-sm text-muted-foreground">
              {[report.author_name ? `By ${report.author_name}` : "", String(report.updated_date || report.created_date || "").slice(0, 10)].filter(Boolean).join(" · ")}
            </p>
            <div className="mt-6 border-t border-border pt-2">
              {(report.blocks || []).map((item) => <BlockView key={item.id} item={item} numberOf={cited.numberOf} />)}
            </div>
            <SourceList list={cited.list} />
            <p className="mt-10 text-xs leading-relaxed text-muted-foreground">
              Written with Truth. Where each claim stands was set by rule from the sources at the time of writing, and may have moved since: the topic page shows where it stands today. The author's own words are the author's.
            </p>
          </article>
        )}
      </main>
    </div>
  );
}
