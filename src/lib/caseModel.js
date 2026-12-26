export const LENSES = [
  { value: "any", label: "All fields" },
  { value: "history", label: "Hidden history" },
  { value: "power", label: "Power & corruption" },
  { value: "war", label: "War & human rights" },
  { value: "occult", label: "Occult & secret societies" },
  { value: "media", label: "Media & propaganda" },
];

export const LENS_LABEL = Object.fromEntries(LENSES.map((lens) => [lens.value, lens.label]));

export const PRESETS = [
  { query: "Nashville Parthenon: temporary plaster building, or fire-proof from the start?", lens: "history" },
  { query: "Killing of civilians in Gaza: what the footage and the court findings show", lens: "war" },
  { query: "The genocide case against Israel at the International Court of Justice", lens: "war" },
  { query: "Which governments have sanctioned Israeli ministers, settlers or settlement groups", lens: "power" },
  { query: "Operation Northwoods and other declassified false-flag plans", lens: "power" },
  { query: "Bohemian Grove: members, rituals and documented influence", lens: "occult" },
];

export const DOC_KINDS = {
  primary: "Original record",
  official: "Official statement",
  court: "Court record",
  academic: "Academic work",
  news: "News report",
  ngo: "Rights or watchdog report",
  reference: "Reference",
  commentary: "Opinion",
  social: "Social post",
  upload: "Your document",
};

export const ENTITY_TYPES = {
  person: { label: "Person", token: "--node-person" },
  institution: { label: "Institution", token: "--node-institution" },
  event: { label: "Event", token: "--node-event" },
  place: { label: "Place", token: "--node-branding" },
  work: { label: "Document or work", token: "--node-work" },
  symbol: { label: "Symbol", token: "--node-symbol" },
  concept: { label: "Idea", token: "--node-concept" },
};

export function entityColor(type) {
  return `hsl(var(${(ENTITY_TYPES[type] || ENTITY_TYPES.concept).token}))`;
}

export function entityLabel(type) {
  return (ENTITY_TYPES[type] || ENTITY_TYPES.concept).label;
}

export const FOOTAGE = {
  verified: { label: "Location and date confirmed", grade: "verified" },
  reported: { label: "Published, footage not independently confirmed", grade: "debated" },
  unverified: { label: "Origin unknown", grade: "speculation" },
};

export function docKind(doc) {
  return DOC_KINDS[doc?.kind] || DOC_KINDS.reference;
}

export function docOrigin(doc) {
  if (doc?.origin === "archive") return "Scanned original · Internet Archive";
  if (doc?.origin === "upload") return "Pasted in by the researcher · origin unchecked";
  try {
    return new URL(doc.url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// How far a quotation has been checked against its source.
export function checkLabel(check, doc) {
  if (doc?.origin === "archive") return "Taken from the scan";
  if (doc?.origin === "upload") return "From your document";
  if (check === "found") return "Wording confirmed on the page";
  return "Page could not be opened to check";
}

export function docNumber(doc) {
  return String(doc?.id || "").replace(/^d/, "");
}

const STOP = new Set("the a an of and or in on at to for was were is are be been that this it its as by with from not no had has have".split(" "));
const words = (text) =>
  String(text || "")
    .toLowerCase()
    .match(/[a-z0-9]{3,}/g)
    ?.filter((word) => !STOP.has(word)) || [];

const overlap = (text, wanted) => words(text).filter((word) => wanted.has(word)).length;

// The words of a document that speak most directly to a claim: the passage sharing the most words
// with it, cut down to the sentences around its best-matching one. Shown as the exhibit.
export function bestPassage(doc, claimText, max = 260) {
  const passages = doc?.passages || [];
  if (!passages.length) return null;
  const wanted = new Set(words(claimText));
  const best = passages.reduce((top, passage) => (overlap(passage.text, wanted) > overlap(top.text, wanted) ? passage : top), passages[0]);
  const clean = String(best.text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return { ...best, text: clean };

  const parts = clean.split(/(?<=[.;:!?])\s+/);
  let centre = 0;
  parts.forEach((part, index) => {
    if (overlap(part, wanted) > overlap(parts[centre], wanted)) centre = index;
  });
  let from = centre;
  let to = centre;
  const size = () => parts.slice(from, to + 1).join(" ").length;
  while (to + 1 < parts.length && size() + parts[to + 1].length < max) to += 1;
  while (from > 0 && size() + parts[from - 1].length < max) from -= 1;
  const text = parts.slice(from, to + 1).join(" ");
  return { ...best, text: `${from > 0 ? "… " : ""}${shortQuote(text, max + 60)}${to < parts.length - 1 && text.length <= max + 60 ? " …" : ""}` };
}

export function shortQuote(text, max = 320) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40))} …`;
}
