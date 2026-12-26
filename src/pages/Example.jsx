import React from "react";
import CasePage from "@/components/case/CasePage";
import { SAMPLE_CASE } from "@/lib/sampleCase";

// /example — a worked case anyone can open, built from real pages (see src/lib/sampleCase.js).
export default function Example() {
  return (
    <CasePage
      status="ready"
      record={SAMPLE_CASE}
      eyebrow="Worked example"
      aside={
        <div className="rounded-md border border-border/60 bg-card/30 p-4 text-[13px] leading-relaxed text-muted-foreground">
          A hidden-history theory tested against three real sources: an 1897 guidebook scanned by the Internet Archive, the
          Tennessee State Library &amp; Archives, and the museum that runs the building. Every quote
          was checked against its page.
        </div>
      }
    />
  );
}
