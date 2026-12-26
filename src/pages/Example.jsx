import React from "react";
import CasePage from "@/components/case/CasePage";
import { SAMPLE_CASE } from "@/lib/sampleCase";

// /example — a worked case anyone can open, built from real pages (see src/lib/sampleCase.js).
export default function Example() {
  return (
    <CasePage
      status="ready"
      record={SAMPLE_CASE}
      badge="Worked example"
      note="Built from three real sources: an 1897 guidebook scanned by the Internet Archive, the Tennessee State Library & Archives, and the museum that runs the building. Every quote was checked against its page."
    />
  );
}
