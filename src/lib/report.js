import { format } from "date-fns";
import { CLAIM_ROLES, FOOTAGE, LENS_LABEL, checkLabel, docKind, docNumber, docOrigin } from "@/lib/caseModel";
import { GRADE_ORDER, gradeCounts, gradeMeta, verdictMeta } from "@/lib/grades";

// Travels with every way a case leaves the app.
export const DISCLAIMER =
  "This is research in progress, compiled automatically from public documents. Each claim is " +
  "graded separately: Verified, Up for debate or Speculation. The verdict on a theory speaks only " +
  "for the documents found here. Check the sources yourself before relying on any of it. A " +
  "connection on the map is not proof of intent or coordination.";

// Everything a report needs, in reading order. Shared by the Markdown export and the print view.
export function reportModel(record) {
  const docs = record?.documents || [];
  const refs = (ids) => (ids || []).map((id) => docs.find((doc) => doc.id === id)).filter(Boolean).map(docNumber);
  const claims = record?.claims || [];
  const counts = gradeCounts(claims);
  const nameOf = (list, id) => (list || []).find((item) => item.id === id)?.label || (list || []).find((item) => item.id === id)?.name || id;

  return {
    title: record?.query || "Untitled case",
    verdict: verdictMeta(record?.verdict)?.label || "",
    verdictBlurb: verdictMeta(record?.verdict)?.blurb || "",
    kernel: record?.kernel || "",
    origin: record?.origin || "",
    lens: LENS_LABEL[record?.lens] || LENS_LABEL.any,
    date: record?.created_date ? format(new Date(record.created_date), "d MMMM yyyy") : "",
    question: record?.question || "",
    finding: record?.finding || "",
    summary: record?.summary || "",
    caseAgainst: record?.case_against || "",
    openQuestions: record?.open_questions || [],
    tally: GRADE_ORDER.map((grade) => `${counts[grade]} ${gradeMeta(grade).label.toLowerCase()}`).join(" · "),
    grades: GRADE_ORDER.map((grade) => ({
      label: gradeMeta(grade).label,
      blurb: gradeMeta(grade).blurb,
      claims: claims
        .filter((claim) => claim.grade === grade)
        .map((claim) => ({
          text: claim.text,
          role: CLAIM_ROLES[claim.role] || "",
          reason: claim.reason || "",
          note: [claim.contradicted ? "Contradicted: independent sources say otherwise." : "", claim.grade_note || ""].filter(Boolean).join(" "),
          supports: refs(claim.supports),
          disputes: refs(claim.disputes),
          wouldSettle: claim.would_settle || "",
        })),
    })).filter((group) => group.claims.length),
    contradictions: (record?.contradictions || []).map((item) => {
      const side = (value) => {
        const doc = docs.find((d) => d.id === value?.doc);
        return { quote: value?.quote || "", source: doc ? `${doc.title}${doc.date ? `, ${doc.date}` : ""}` : "", ref: docNumber(doc) };
      };
      return { title: item.title, a: side(item.a), b: side(item.b), conflict: item.conflict || "", ordinary: item.ordinary_explanation || "" };
    }),
    links: (record?.links || []).map((link) => ({
      text: `${nameOf(record.entities, link.source)} — ${link.relation} — ${nameOf(record.entities, link.target)}`,
      grade: gradeMeta(link.grade).label,
      refs: refs(link.docs),
    })),
    places: (record?.places || []).map((place) => ({
      name: place.name,
      date: place.date || "",
      what: place.what_happened || "",
    })),
    routes: (record?.routes || []).map((route) => ({
      text: `${nameOf(record.places, route.from)} → ${nameOf(record.places, route.to)}: ${route.label}`,
      grade: gradeMeta(route.grade).label,
    })),
    videos: (record?.videos || []).map((video) => ({
      title: video.title,
      by: [video.publisher, video.date].filter(Boolean).join(", "),
      status: (FOOTAGE[video.verification] || FOOTAGE.unverified).label + (video.verified_by ? ` (${video.verified_by})` : ""),
      shows: video.shows || "",
      url: video.url,
      graphic: Boolean(video.graphic),
    })),
    documents: docs.map((doc) => ({
      ref: docNumber(doc),
      title: doc.title,
      by: [doc.author, doc.date].filter(Boolean).join(", "),
      kind: docKind(doc),
      origin: docOrigin(doc),
      url: doc.url || "",
      passages: (doc.passages || []).map((p) => ({ text: p.text, check: checkLabel(p.check, doc) })),
    })),
  };
}

const cite = (refs) => (refs.length ? ` [${refs.join(", ")}]` : "");

export function caseMarkdown(record) {
  const m = reportModel(record);
  const out = [];
  out.push(`# ${m.title}`, "", `*${[m.lens, m.date, m.tally].filter(Boolean).join(" · ")}*`, "");
  if (m.question) out.push(`**Question tested:** ${m.question}`, "");
  if (m.verdict) out.push(`**Verdict on the theory:** ${m.verdict}. ${m.verdictBlurb}`, "");
  out.push("## Finding", "", m.finding, "");
  if (m.summary) out.push(m.summary, "");
  if (m.kernel) out.push("## What is on the record", "", m.kernel, "");
  if (m.origin) out.push("## Where the theory comes from", "", m.origin, "");
  if (m.caseAgainst) out.push("## The case against the theory", "", m.caseAgainst, "");
  out.push(`> ${DISCLAIMER}`, "");

  m.grades.forEach((group) => {
    out.push(`## ${group.label}`, "", `*${group.blurb}*`, "");
    group.claims.forEach((claim) => {
      out.push(`- ${claim.role ? `${claim.role}: ` : ""}**${claim.text}**${cite(claim.supports)}`);
      if (claim.reason) out.push(`  - Why: ${claim.reason}`);
      if (claim.note) out.push(`  - ${claim.note}`);
      if (claim.disputes.length) out.push(`  - Disputed by: [${claim.disputes.join(", ")}]`);
      if (claim.wouldSettle) out.push(`  - Would settle it: ${claim.wouldSettle}`);
    });
    out.push("");
  });

  if (m.contradictions.length) {
    out.push("## Documents compared", "");
    m.contradictions.forEach((item) => {
      out.push(`### ${item.title}`, "");
      out.push(`> "${item.a.quote}"`, `> — ${item.a.source} [${item.a.ref}]`, "");
      out.push(`> "${item.b.quote}"`, `> — ${item.b.source} [${item.b.ref}]`, "");
      if (item.conflict) out.push(`**What differs:** ${item.conflict}`, "");
      if (item.ordinary) out.push(`**Ordinary explanation:** ${item.ordinary}`, "");
    });
  }

  if (m.links.length) {
    out.push("## Connections", "");
    m.links.forEach((link) => out.push(`- ${link.text} (${link.grade})${cite(link.refs)}`));
    out.push("");
  }
  if (m.places.length) {
    out.push("## Places", "");
    m.places.forEach((place) => out.push(`- **${place.name}**${place.date ? ` (${place.date})` : ""}: ${place.what}`));
    m.routes.forEach((route) => out.push(`- ${route.text} (${route.grade})`));
    out.push("");
  }
  if (m.videos.length) {
    out.push("## Footage", "");
    m.videos.forEach((video) => {
      out.push(`- [${video.title}](${video.url})${video.by ? `, ${video.by}` : ""}. ${video.status}.${video.graphic ? " Graphic." : ""} ${video.shows}`.trim());
    });
    out.push("");
  }
  if (m.openQuestions.length) {
    out.push("## Still open", "");
    m.openQuestions.forEach((question) => out.push(`- ${question}`));
    out.push("");
  }

  out.push("## Sources", "");
  m.documents.forEach((doc) => {
    const title = doc.url ? `[${doc.title}](${doc.url})` : doc.title;
    out.push(`${doc.ref}. ${title}${doc.by ? `, ${doc.by}` : ""}. ${doc.kind}. ${doc.origin}`);
    doc.passages.forEach((p) => out.push(`   - "${p.text}" (${p.check})`));
  });
  out.push("", "---", "", `*${DISCLAIMER}*`, "", "*Generated by PatternDecoder.*", "");
  return out.join("\n");
}

export function reportFilename(record, extension) {
  const base = String(record?.query || "case")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `patterndecoder-${base || "case"}.${extension}`;
}

export function downloadMarkdown(record) {
  const blob = new Blob([caseMarkdown(record)], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = reportFilename(record, "md");
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The PDF is the browser's own "Save as PDF" over the print stylesheet (no extra packages).
export function printReport(record) {
  const previous = document.title;
  document.title = reportFilename(record, "pdf").replace(/\.pdf$/, "");
  window.print();
  document.title = previous;
}
