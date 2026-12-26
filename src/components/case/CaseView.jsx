import React, { Suspense, lazy, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import CaseHeader from "./CaseHeader";
import ClaimList from "./ClaimList";
import Compare from "./Compare";
import Connections from "./Connections";
import DocumentList from "./DocumentList";
import Footage from "./Footage";

const WorldMap = lazy(() => import("./WorldMap"));

// One case, read the same way wherever it is opened: the owner's page, a public link, the example.
export default function CaseView({ record }) {
  const [tab, setTab] = useState("findings");
  useEffect(() => setTab("findings"), [record?.id, record?.share_id]);

  const tabs = [
    { key: "findings", label: "Findings", count: (record.claims || []).length },
    { key: "documents", label: "Documents compared", count: (record.contradictions || []).length },
    { key: "connections", label: "Connections", count: (record.links || []).length },
    { key: "map", label: "World map", count: (record.places || []).length },
    { key: "footage", label: "Footage", count: (record.videos || []).length },
  ];

  return (
    <>
      <CaseHeader record={record} />

      <div className="sticky top-[64px] z-20 -mx-5 mt-8 border-y border-border/60 bg-background/90 px-5 backdrop-blur-md lg:-mx-8 lg:px-8">
        <div role="tablist" aria-label="Sections of this case" className="flex gap-1 overflow-x-auto">
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={`shrink-0 border-b-2 px-3 py-3.5 label-xs transition-colors ${
                  active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
                <span className="ml-2 text-muted-foreground/50">{item.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-7" role="tabpanel">
        {tab === "findings" ? <ClaimList record={record} /> : null}
        {tab === "documents" ? (
          <div className="space-y-12">
            <Compare record={record} />
            <DocumentList record={record} />
          </div>
        ) : null}
        {tab === "connections" ? <Connections record={record} /> : null}
        {tab === "map" ? (
          <Suspense fallback={<Loader2 className="h-5 w-5 animate-spin text-primary/60" />}>
            <WorldMap record={record} />
          </Suspense>
        ) : null}
        {tab === "footage" ? <Footage record={record} /> : null}
      </div>
    </>
  );
}
