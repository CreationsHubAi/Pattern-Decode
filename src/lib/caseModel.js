export const LENSES = [
  { value: "any", label: "Any theory" },
  { value: "state", label: "Government & intelligence" },
  { value: "deaths", label: "Assassinations & deaths" },
  { value: "science", label: "Science & medicine" },
  { value: "space", label: "Space & UFOs" },
  { value: "societies", label: "Secret societies & elites" },
  { value: "history", label: "Hidden history" },
  { value: "media", label: "Staged events & media" },
];

// The last three are fields that cases saved before the app turned to conspiracy theories still carry.
export const LENS_LABEL = Object.fromEntries([
  ...LENSES.map((lens) => [lens.value, lens.label]),
  ["power", "Power & corruption"],
  ["war", "War & human rights"],
  ["occult", "Occult & secret societies"],
]);

// A spread on purpose: some of these are on the record, some are not, some are in between.
export const PRESETS = [
  { query: "The CIA secretly tested mind-control drugs on people who never agreed to it (MKUltra)", lens: "state" },
  { query: "The Apollo Moon landings were staged in a film studio", lens: "space" },
  { query: "Lee Harvey Oswald did not act alone in killing President Kennedy", lens: "deaths" },
  { query: "The second Gulf of Tonkin attack never happened and was used to justify war in Vietnam", lens: "state" },
  { query: "Fluoride is put in drinking water to harm or pacify the public", lens: "science" },
  { query: "Bohemian Grove is where the powerful secretly decide policy", lens: "societies" },
];

// Whose claim it is: the theory's own, or the established account's.
export const CLAIM_ROLES = {
  theory: "The theory says",
  record: "The established account says",
};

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
