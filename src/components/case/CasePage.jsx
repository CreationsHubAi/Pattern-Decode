import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { format } from "date-fns";
import SiteHeader from "@/components/SiteHeader";
import CaseView from "./CaseView";
import ExportControls from "./ExportControls";
import ReportPrint from "./ReportPrint";
import { LENS_LABEL } from "@/lib/caseModel";

const HEADER_LINK =
  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border border-border/70 px-3 py-2 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";

// The frame around a case: header, title line, report buttons, and whatever the page adds beside
// the title (the owner's share control, a note on the example).
export default function CasePage({ status, record, eyebrow, aside, missingTitle, missingText, backLabel = "Test another theory" }) {
  const back = (
    <Link to="/" className={HEADER_LINK}>
      <ArrowLeft className="h-3 w-3" />
      <span className="sm:hidden">New</span>
      <span className="hidden sm:inline">{backLabel}</span>
    </Link>
  );

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (status !== "ready" || !record) {
    return (
      <div className="min-h-screen">
        <SiteHeader right={back} />
        <div className="mx-auto max-w-xl px-6 py-28 text-center">
          <h1 className="font-heading text-3xl">{missingTitle}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{missingText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <SiteHeader right={back} />
        <main className="mx-auto max-w-[1440px] px-5 pb-20 pt-8 lg:px-8">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
            <div className="min-w-0">
              {eyebrow ? <div className="label-xs mb-3 text-primary/70">{eyebrow}</div> : null}
              <h1 className="font-heading text-3xl leading-tight sm:text-4xl">{record.query}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="label-xs text-primary/70">{LENS_LABEL[record.lens] || LENS_LABEL.any}</span>
                <span className="label-xs text-muted-foreground/50">
                  {(record.documents || []).length} documents · {(record.claims || []).length} claims
                </span>
                {record.created_date ? (
                  <span className="label-xs text-muted-foreground/40">
                    {format(new Date(record.created_date), "d MMM yyyy")}
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                <ExportControls record={record} />
              </div>
            </div>
            {aside}
          </div>

          <CaseView record={record} />
        </main>
      </div>
      <ReportPrint record={record} />
    </div>
  );
}
