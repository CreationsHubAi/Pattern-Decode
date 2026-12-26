import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import CasePage from "@/components/case/CasePage";
import FollowUp from "@/components/case/FollowUp";
import ShareControl from "@/components/case/ShareControl";
import { mergeCase } from "@/lib/mergeCase";

// /case/:id — the owner's view of a saved case.
export default function CaseDetail() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState("loading");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Runs a follow-up search and folds what it finds into this case.
  const searchFurther = async (query) => {
    setSearching(true);
    setSearchError("");
    try {
      const response = await base44.functions.invoke("investigate", { query, lens: record.lens || "any", parent: record.query });
      if (response.data?.error) throw new Error(response.data.error);
      const patch = mergeCase(record, response.data.investigation, query);
      await base44.entities.Investigation.update(record.id, patch);
      setRecord((current) => ({ ...current, ...patch }));
      return true;
    } catch (err) {
      setSearchError(err?.response?.data?.error || err?.message || "The search could not be completed. Nothing was added.");
      return false;
    } finally {
      setSearching(false);
    }
  };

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
      top={record ? <FollowUp busy={searching} error={searchError} onSearch={searchFurther} /> : null}
      actions={
        record ? (
          <ShareControl record={record} onChange={(patch) => setRecord((current) => ({ ...current, ...patch }))} />
        ) : null
      }
    />
  );
}
