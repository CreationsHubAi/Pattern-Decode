import React, { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import ClaimList from "./ClaimList";
import Compare from "./Compare";
import Connections from "./Connections";
import DocumentList from "./DocumentList";
import Footage from "./Footage";
import { DISCLAIMER } from "@/lib/report";

const WorldMap = lazy(() => import("./WorldMap"));

const plural = (n, word) => `${n || 0} ${word}${n === 1 ? "" : "s"}`;

export function caseTabs(record) {
  return [
    { key: "findings", label: "Findings", count: (record.claims || []).length },
    { key: "documents", label: "Documents", count: (record.documents || []).length },
    { key: "connections", label: "Connections", count: (record.links || []).length },
    { key: "map", label: "World map", short: "Map", count: (record.places || []).length },
    { key: "footage", label: "Footage", count: (record.videos || []).length },
  ];
}

// The body of a case for the chosen section.
export default function CaseView({ record, tab }) {
  return (
    <div role="tabpanel">
      {tab === "findings" ? (
        <div className="grid gap-5">
          <ClaimList record={record} />
          <div className="grid gap-5 md:grid-cols-2">
            {record.summary ? (
              <section className="panel p-4 sm:p-6">
                <h2 className="text-lg font-bold">Summary</h2>
                <p className="mt-2 text-muted-foreground">{record.summary}</p>
              </section>
            ) : null}
            {record.case_against ? (
              <section id="case-against" className="panel scroll-mt-32 p-4 sm:p-6">
                <h2 className="text-lg font-bold">The case against</h2>
                <p className="mt-2 text-muted-foreground">{record.case_against}</p>
              </section>
            ) : null}
          </div>
          {(record.followups || []).length ? (
            <section className="panel overflow-hidden">
              <h2 className="border-b border-border bg-secondary px-4 py-3 text-lg font-bold sm:px-6">Follow-up searches</h2>
              <ol className="divide-y divide-border">
                {record.followups.map((item, index) => (
                  <li key={index} className="px-4 py-4 sm:px-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="font-bold">{item.query}</h3>
                      <span className="text-[13.5px] text-muted-foreground">
                        {[
                          item.date ? format(new Date(item.date), "d MMM yyyy") : null,
                          `added ${plural(item.added?.claims, "claim")}, ${plural(item.added?.documents, "source")}`,
                        ].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                    {item.finding ? <p className="mt-1 max-w-[80ch]">{item.finding}</p> : null}
                    {item.case_against ? (
                      <p className="mt-1.5 max-w-[80ch] text-[14.5px] text-muted-foreground"><b className="text-foreground">The case against:</b> {item.case_against}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <p className="max-w-[90ch] text-[13.5px] text-muted-foreground">{DISCLAIMER}</p>
        </div>
      ) : null}
      {tab === "documents" ? (
        <div className="grid gap-5">
          <Compare record={record} />
          <DocumentList record={record} />
        </div>
      ) : null}
      {tab === "connections" ? <Connections record={record} /> : null}
      {tab === "map" ? (
        <Suspense fallback={<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}>
          <WorldMap record={record} />
        </Suspense>
      ) : null}
      {tab === "footage" ? <Footage record={record} /> : null}
    </div>
  );
}
