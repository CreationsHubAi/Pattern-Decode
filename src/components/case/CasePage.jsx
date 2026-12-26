import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import SiteHeader from "@/components/SiteHeader";
import CaseView, { caseTabs } from "./CaseView";
import ExportControls from "./ExportControls";
import ReportPrint from "./ReportPrint";
import { LENS_LABEL } from "@/lib/caseModel";

// The frame around a case: the bar with its section tabs, the case band (title, finding, share
// and report buttons), and the chosen section below.
export default function CasePage({ status, record, badge, actions, note, top, missingTitle, missingText, newLabel }) {
  const [tab, setTab] = useState("findings");
  useEffect(() => setTab("findings"), [record?.id, record?.share_id]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }

  if (status !== "ready" || !record) {
    return (
      <div className="min-h-screen">
        <SiteHeader newLabel={newLabel} />
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="text-2xl font-bold">{missingTitle}</h1>
          <p className="mt-2 text-muted-foreground">{missingText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <SiteHeader newLabel={newLabel}>
          <nav role="tablist" aria-label="Sections of this case" className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">
            {caseTabs(record).map((item) => {
              const on = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(item.key)}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-y-[3px] border-transparent px-3 py-2.5 text-[15px] transition-colors ${
                    on ? "border-b-sticker font-semibold text-white" : "text-primary-foreground/75 hover:text-white"
                  }`}
                >
                  {item.label} <span className="text-[12.5px] tabular-nums opacity-70">{item.count}</span>
                </button>
              );
            })}
          </nav>
        </SiteHeader>

        <div className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8 lg:px-6">
            <div className="min-w-0">
              <h1 className="text-[22px] font-bold leading-tight tracking-tight sm:text-[26px]">{record.query}</h1>
              {record.finding ? <p className="mt-1.5 max-w-[75ch] text-muted-foreground">{record.finding}</p> : null}
              <p className="mt-2 flex flex-wrap gap-x-2 text-[13.5px] text-muted-foreground">
                {badge ? <span className="rounded-sm bg-accent px-2 font-semibold text-foreground">{badge}</span> : null}
                <span>
                  {[
                    LENS_LABEL[record.lens] || LENS_LABEL.any,
                    `${(record.documents || []).length} documents`,
                    (record.followups || []).length ? `${record.followups.length} follow-up ${record.followups.length === 1 ? "search" : "searches"}` : null,
                    record.created_date ? format(new Date(record.created_date), "d MMM yyyy") : null,
                  ].filter(Boolean).join(" · ")}
                </span>
              </p>
              {note ? <p className="mt-2 max-w-[75ch] text-[13.5px] text-muted-foreground">{note}</p> : null}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {actions}
              <ExportControls record={record} />
            </div>
          </div>
        </div>

        <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-5 lg:px-6">
          {top}
          <CaseView record={record} tab={tab} />
        </main>
      </div>
      <ReportPrint record={record} />
    </div>
  );
}
