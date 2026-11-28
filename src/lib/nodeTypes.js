export const NODE_TYPES = {
  person: { label: "Figure", token: "--node-person" },
  work: { label: "Work", token: "--node-work" },
  branding: { label: "Branding", token: "--node-branding" },
  symbol: { label: "Symbol", token: "--node-symbol" },
  institution: { label: "Institution", token: "--node-institution" },
  concept: { label: "Concept", token: "--node-concept" },
  event: { label: "Event", token: "--node-event" },
};

export const NODE_TYPE_LIST = Object.keys(NODE_TYPES);

export function nodeColor(type) {
  const entry = NODE_TYPES[type] || NODE_TYPES.symbol;
  return `hsl(var(${entry.token}))`;
}

export function nodeTypeLabel(type) {
  return (NODE_TYPES[type] || NODE_TYPES.symbol).label;
}

export function edgeWeight(confidence) {
  const value = Number(confidence);
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5;
}