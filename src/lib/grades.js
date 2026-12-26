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

export function gradeTint(grade) {
  return `hsl(var(${gradeMeta(grade).token}-tint))`;
}

export function gradeCounts(items) {
  const counts = { verified: 0, debated: 0, speculation: 0 };
  (items || []).forEach((item) => {
    counts[GRADES[item?.grade] ? item.grade : "speculation"] += 1;
  });
  return counts;
}
