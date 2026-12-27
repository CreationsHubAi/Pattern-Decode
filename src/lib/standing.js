import { CircleCheck, CircleHelp, CircleX, Scale, User, Landmark, CalendarDays, MapPin, BookOpen, Shapes, Lightbulb } from "lucide-react";

// Where a claim stands today. Set by rule in base44/shared/topic.ts; these are only the words
// and colours for it.
export const STANDING = {
  established: { label: "Established", icon: CircleCheck, tone: "established", short: "Two or more independent sources back it, with the wording confirmed on the page." },
  conflicted: { label: "Conflicted", icon: Scale, tone: "conflicted", short: "Sources back it and sources dispute it." },
  rejected: { label: "Rejected", icon: CircleX, tone: "rejected", short: "No source backs it, and two or more independent sources contradict it." },
  lead: { label: "Lead", icon: CircleHelp, tone: "lead", short: "Not settled either way. One source, or none yet: worth following." },
};
export const STANDING_ORDER = ["established", "conflicted", "rejected", "lead"];

export const toneColor = (tone) => `hsl(var(--st-${tone}))`;

export const ENTITY = {
  person: { label: "Person", icon: User, color: "hsl(var(--et-person))" },
  institution: { label: "Institution", icon: Landmark, color: "hsl(var(--et-institution))" },
  event: { label: "Event", icon: CalendarDays, color: "hsl(var(--et-event))" },
  place: { label: "Place", icon: MapPin, color: "hsl(var(--et-place))" },
  work: { label: "Work", icon: BookOpen, color: "hsl(var(--et-work))" },
  symbol: { label: "Symbol", icon: Shapes, color: "hsl(var(--et-symbol))" },
  concept: { label: "Concept", icon: Lightbulb, color: "hsl(var(--et-concept))" },
};

export const KIND = {
  primary: "Original record",
  official: "Official statement",
  court: "Court record",
  academic: "Academic",
  news: "News report",
  ngo: "Watchdog report",
  reference: "Reference",
  commentary: "Opinion",
  social: "Social post",
  upload: "Contributed file",
};

export const FOOTAGE = {
  verified: { label: "Origin confirmed", tone: "established" },
  reported: { label: "Published, unconfirmed", tone: "conflicted" },
  unverified: { label: "Origin unknown", tone: "lead" },
};

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^(www|m|en)\./, "");
  } catch {
    return "";
  }
}

export function sourceFrom(doc) {
  if (!doc) return "";
  if (doc.origin === "archive") return "Internet Archive";
  if (doc.origin === "contributed") return `Contributed by ${doc.contributed_by || "a researcher"}`;
  return hostOf(doc.url);
}

const IMAGE_FROM = { commons: "Wikimedia Commons", openverse: "Openverse", loc: "Library of Congress" };

// Where a photograph was found: the archive it came from, or the site it is on.
export function imageFrom(image) {
  if (!image) return "";
  if (image.origin === "contributed") return "Contributed";
  return IMAGE_FROM[image.origin] || hostOf(image.url);
}

export const byId = (items, id) => (items || []).find((item) => item.id === id) || null;
