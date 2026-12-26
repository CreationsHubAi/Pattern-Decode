import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import CasePage from "@/components/case/CasePage";
import ShareControl from "@/components/case/ShareControl";

// /case/:id — the owner's view of a saved case.
export default function CaseDetail() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    base44.entities.Investigation.get(id)
      .then((found) => {
        if (!alive) return;
        setRecord(found);
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <CasePage
      status={status}
      record={record}
      missingTitle="This case is not in your archive"
      missingText="It may have been removed, or the link may be incomplete."
      actions={
        record ? (
          <ShareControl record={record} onChange={(patch) => setRecord((current) => ({ ...current, ...patch }))} />
        ) : null
      }
    />
  );
}
