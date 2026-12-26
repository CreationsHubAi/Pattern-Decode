import React from "react";
import { FileDown, Printer } from "lucide-react";
import { downloadMarkdown, printReport } from "@/lib/report";

// The full report, through the browser's print dialog ("Save as PDF") or as a Markdown file.
export default function ExportControls({ record }) {
  return (
    <>
      <button type="button" onClick={() => printReport(record)} className="btn">
        <Printer className="h-4 w-4" aria-hidden="true" /> PDF
      </button>
      <button type="button" onClick={() => downloadMarkdown(record)} className="btn">
        <FileDown className="h-4 w-4" aria-hidden="true" /> Markdown
      </button>
    </>
  );
}
