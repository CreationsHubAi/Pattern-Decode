import React, { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import ClaimList from "./ClaimList";
import Compare from "./Compare";
import Connections from "./Connections";
import DocumentList from "./DocumentList";
import Footage from "./Footage";
import { DISCLAIMER } from "@/lib/report";

const WorldMap = lazy(() => import("./WorldMap"));

export function caseTabs(record) {
  return [
    { key: "findings", label: "Findings", count: (record.claims || []).length },
    { key: "documents", label: "Documents", count: (record.documents || []).length },
    { key: "connections", label: "Connections", count: (record.links || []).length },
    { key: "map", label: "World map", count: (record.places || []).length },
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
              <section className="panel p-4 sm:p-6">
                <h2 className="text-lg font-bold">The case against</h2>
                <p className="mt-2 text-muted-foreground">{record.case_against}</p>
              </section>
            ) : null}
          </div>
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
