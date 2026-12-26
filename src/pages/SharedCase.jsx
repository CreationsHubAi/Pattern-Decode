import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import CasePage from "@/components/case/CasePage";
import { addNoIndex, fetchSharedCase } from "@/lib/share";

// /r/:shareId — the public, read-only case. Anyone with the link can open it, signed in or not.
export default function SharedCase() {
  const { shareId } = useParams();
  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => addNoIndex(), []);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    fetchSharedCase(shareId)
      .then((found) => {
        if (!alive) return;
        setRecord(found);
        setStatus(found ? "ready" : "missing");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [shareId]);

  useEffect(() => {
    if (status !== "ready" || !record?.query) return undefined;
    const previous = document.title;
    document.title = `${record.query} · PatternDecoder`;
    return () => {
      document.title = previous;
    };
  }, [status, record]);

  return (
    <CasePage
      status={status}
      record={record}
      eyebrow="Shared case · read only"
      backLabel="Run your own"
      missingTitle="This case isn't public"
      missingText="Its owner may have unpublished it, or the link may be incomplete."
    />
  );
}
