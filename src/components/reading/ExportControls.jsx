import React from "react";
import { FileDown, Printer } from "lucide-react";
import { downloadMarkdown, printReport } from "@/lib/report";

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-sm border border-border/70 px-3 py-2 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";

// The full report, as a Markdown file or through the browser's print dialog ("Save as PDF").
export default function ExportControls({ reading }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="label-xs mr-1 text-muted-foreground/45">Report</span>
      <button type="button" onClick={() => printReport(reading)} className={BUTTON}>
        <Printer className="h-3 w-3" /> PDF
      </button>
      <button type="button" onClick={() => downloadMarkdown(reading)} className={BUTTON}>
        <FileDown className="h-3 w-3" /> Markdown
      </button>
    </div>
  );
}
