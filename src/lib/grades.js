// The three grades. The rules that decide them run on the server (base44/shared/investigation.ts).
export const GRADES = {
  verified: {
    label: "Verified",
    token: "--grade-verified",
    blurb: "Two or more independent sources back it, with the quoted wording confirmed on the page.",
  },
  debated: {
    label: "Up for debate",
    token: "--grade-debated",
    blurb: "A credible source backs it, but it is contested or not yet independently confirmed.",
  },
  speculation: {
    label: "Speculation",
    token: "--grade-speculation",
    blurb: "An inference, or a claim no document found here supports.",
  },
};

export const GRADE_ORDER = ["verified", "debated", "speculation"];

export function gradeMeta(grade) {
  return GRADES[grade] || GRADES.speculation;
}

export function gradeColor(grade) {
  return `hsl(var(${gradeMeta(grade).token}))`;
}

export function gradeCounts(items) {
  const counts = { verified: 0, debated: 0, speculation: 0 };
  (items || []).forEach((item) => {
    counts[GRADES[item?.grade] ? item.grade : "speculation"] += 1;
  });
  return counts;
}

// The verdict on a theory as a whole. It is counted from the grades of the claims the theory
// itself makes (theoryVerdict in base44/shared/investigation.ts), and only speaks for the
// documents found in this case.
export const VERDICTS = {
  confirmed: {
    label: "Borne out by the record",
    token: "--grade-verified",
    blurb: "At least two thirds of what the theory claims is verified here, and nothing it claims is contradicted.",
  },
  partly: {
    label: "Part documented, part not",
    token: "--grade-debated",
    blurb: "Some of what the theory claims is verified here. The rest is contested, unsupported or contradicted.",
  },
  contested: {
    label: "Still contested",
    token: "--grade-debated",
    blurb: "Credible sources back some of what the theory claims, but none of it is verified here.",
  },
  unsupported: {
    label: "No support found",
    token: "--grade-speculation",
    blurb: "No document found here backs what the theory claims. That is not proof it is false.",
  },
  contradicted: {
    label: "Contradicted by the record",
    token: "--grade-contradicted",
    blurb: "None of what the theory claims is verified here, and independent sources contradict at least half of it.",
  },
  unrated: {
    label: "Not rated",
    token: "--grade-speculation",
    blurb: "The documents could not be tied to specific claims of the theory.",
  },
};

export const VERDICT_ORDER = ["confirmed", "partly", "contested", "unsupported", "contradicted"];

export function verdictMeta(verdict) {
  return VERDICTS[verdict] || null;
}
