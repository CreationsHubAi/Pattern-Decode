import { format } from "date-fns";
import { DOMAIN_LABEL } from "@/lib/domains";
import { nodeTypeLabel } from "@/lib/nodeTypes";
import { mediaLabel, nodeMedia } from "@/lib/mediaTypes";
import { citedLineage, edgeTrail, trailMeta } from "@/lib/trails";
import { verdictMeta } from "@/lib/verdict";

// The closing disclaimer travels with every way a reading leaves the app.
export const DISCLAIMER =
  "Readings are interpretive analysis of public material. Resemblance in imagery is a pattern of " +
  "culture, not evidence of intent, membership or conspiracy. Every map separates what is observed " +
  "from what is inferred, and marks how firmly each link holds.";

export const CONFIDENCE_LABEL = {
  strong: "Coherent pattern",
  moderate: "Partial pattern",
  speculative: "Faint signal",
};

// Everything a report needs, in reading order. Shared by the Markdown export and the print view
// so the two never drift apart.
export function reportModel(reading) {
  const nodes = reading?.nodes || [];
  const edges = reading?.edges || [];
  const labelOf = (id) => nodes.find((node) => node.id === id)?.label || id;
  const verdict = reading?.verdict || {};

  return {
    title: reading?.query || "Untitled reading",
    domain: DOMAIN_LABEL[reading?.domain] || "All media",
    date: reading?.created_date ? format(new Date(reading.created_date), "d MMMM yyyy") : "",
    counts: `${nodes.length} nodes · ${edges.length} links`,
    verdict: {
      label: verdictMeta(verdict.level)?.label || "Resemblance read",
      blurb: verdictMeta(verdict.level)?.blurb || "",
      statement: verdict.statement || "",
      whatWouldChangeIt: verdict.what_would_change_it || "",
    },
    confidence: CONFIDENCE_LABEL[reading?.confidence] || CONFIDENCE_LABEL.moderate,
    thesis: reading?.thesis || "",
    summary: reading?.summary || "",
    lineage: citedLineage(edges).map((edge) => ({
      from: labelOf(edge.source),
      relation: edge.relation,
      to: labelOf(edge.target),
      citation: edge.citation || "",
      citationUrl: edge.citation_url || "",
    })),
    comparisons: edges
      .filter((edge) => edgeTrail(edge) === "resemblance")
      .map((edge) => ({
        from: labelOf(edge.source),
        relation: edge.relation,
        to: labelOf(edge.target),
        shared: edge.shared_features || "",
        differing: edge.differing_features || "",
        confidence: Math.round((Number(edge.confidence) || 0) * 100),
      })),
    nodes: nodes.map((node) => ({
      label: node.label,
      type: nodeTypeLabel(node.type),
      media: mediaLabel(nodeMedia(node)),
      artifact: node.artifact || "",
      features: node.visual_features || "",
      lineage: node.lineage || "",
      evidence: node.evidence || "",
      significance: node.significance || "",
      source: node.source || "",
      sourceUrl: node.source_url || "",
      imageUrl: node.image_url || "",
      links: edges
        .filter((edge) => edge.source === node.id || edge.target === node.id)
        .map((edge) => ({
          trail: trailMeta(edgeTrail(edge)).short,
          relation: edge.relation,
          other: labelOf(edge.source === node.id ? edge.target : edge.source),
        })),
    })),
    sources: (reading?.sources || []).filter((source) => source?.title),
  };
}

const link = (text, url) => (url ? `[${text}](${url})` : text);

export function readingMarkdown(reading) {
  const m = reportModel(reading);
  const out = [];
  out.push(`# ${m.title}`, "");
  out.push(`*${[m.domain, m.date, m.counts].filter(Boolean).join(" · ")}*`, "");

  out.push(`## Verdict: ${m.verdict.label}`, "");
  if (m.verdict.statement) out.push(m.verdict.statement, "");
  if (m.verdict.blurb) out.push(`> ${m.verdict.blurb}`, "");
  if (m.verdict.whatWouldChangeIt) out.push(`**What would move this:** ${m.verdict.whatWouldChangeIt}`, "");
  out.push(`**Confidence:** ${m.confidence}`, "");
  out.push(`> ${DISCLAIMER}`, "");

  out.push("## The reading", "");
  if (m.thesis) out.push(`**${m.thesis}**`, "");
  if (m.summary) out.push(m.summary, "");

  if (m.lineage.length) {
    out.push("## Documented lineage", "");
    m.lineage.forEach((item) => {
      out.push(`- ${item.from} — *${item.relation}* — ${item.to}${item.citation ? `. ${link(item.citation, item.citationUrl)}` : ""}`);
    });
    out.push("");
  }

  if (m.comparisons.length) {
    out.push("## Visual comparisons", "");
    m.comparisons.forEach((item) => {
      out.push(`### ${item.from} ↔ ${item.to} (${item.confidence}%)`, "");
      if (item.relation) out.push(`*${item.relation}*`, "");
      if (item.shared) out.push(`- **Shared:** ${item.shared}`);
      if (item.differing) out.push(`- **Differs:** ${item.differing}`);
      out.push("");
    });
  }

  out.push("## Evidence", "");
  m.nodes.forEach((node) => {
    out.push(`### ${node.label}`, "");
    out.push(`*${node.type} · ${node.media}*`, "");
    if (node.artifact) out.push(`- **Artefact:** ${node.artifact}`);
    if (node.features) out.push(`- **Observable features:** ${node.features}`);
    if (node.lineage) out.push(`- **Documented lineage:** ${node.lineage}`);
    if (node.evidence) out.push(`- **Observed:** ${node.evidence}`);
    if (node.significance) out.push(`- **Significance:** ${node.significance}`);
    if (node.source) out.push(`- **Source:** ${link(node.source, node.sourceUrl)}`);
    if (node.imageUrl) out.push(`- **Image:** ${node.imageUrl}`);
    if (node.links.length) {
      out.push(`- **Links:** ${node.links.map((l) => `${l.other} (${l.trail}, ${l.relation})`).join("; ")}`);
    }
    out.push("");
  });

  if (m.sources.length) {
    out.push("## Sources", "");
    m.sources.forEach((source) => out.push(`- ${link(source.title, source.url)}`));
    out.push("");
  }

  out.push("---", "", `*${DISCLAIMER}*`, "", "*Generated by PatternDecoder.*", "");
  return out.join("\n");
}

export function reportFilename(reading, extension) {
  const base = String(reading?.query || "reading")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `patterndecoder-${base || "reading"}.${extension}`;
}

export function downloadMarkdown(reading) {
  const blob = new Blob([readingMarkdown(reading)], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = reportFilename(reading, "md");
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The PDF is the browser's own "Save as PDF" over the print stylesheet (no extra packages).
export function printReport(reading) {
  const previous = document.title;
  document.title = reportFilename(reading, "pdf").replace(/\.pdf$/, "");
  window.print();
  document.title = previous;
}
