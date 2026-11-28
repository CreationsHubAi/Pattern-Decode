export const TRAILS = {
  genealogy: {
    label: "Documented lineage",
    short: "Lineage",
    token: "--trail-genealogy",
    blurb: "A dated, sourced chain of origin or influence.",
  },
  resemblance: {
    label: "Visual comparison",
    short: "Resemblance",
    token: "--trail-resemblance",
    blurb: "Observable features shared — and where they differ.",
  },
  context: {
    label: "Context",
    short: "Context",
    token: "--trail-context",
    blurb: "Where a thing appears. No claim about influence.",
  },
};

export const TRAIL_ORDER = ["genealogy", "resemblance", "context"];

export function edgeTrail(edge) {
  if (edge?.trail && TRAILS[edge.trail]) return edge.trail;
  if (edge?.shared_features || edge?.differing_features) return "resemblance";
  if (edge?.citation) return "genealogy";
  return "context";
}

export function trailMeta(trail) {
  return TRAILS[trail] || TRAILS.context;
}

export function trailColor(trail) {
  return `hsl(var(${trailMeta(trail).token}))`;
}

export function trailCounts(edges) {
  const tally = {};
  (edges || []).forEach((edge) => {
    const key = edgeTrail(edge);
    tally[key] = (tally[key] || 0) + 1;
  });
  return tally;
}

export function citedLineage(edges) {
  return (edges || []).filter(
    (edge) => edgeTrail(edge) === "genealogy" && (edge.citation || edge.citation_url)
  );
}