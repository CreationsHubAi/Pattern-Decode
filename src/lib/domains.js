export const DOMAINS = [
  { value: "any", label: "All media" },
  { value: "actors", label: "Actors" },
  { value: "film", label: "Film & TV" },
  { value: "music", label: "Music" },
  { value: "news", label: "News" },
  { value: "politics", label: "Politics" },
  { value: "books", label: "Books" },
  { value: "social", label: "Social media" },
];

export const DOMAIN_LABEL = DOMAINS.reduce((acc, d) => {
  acc[d.value] = d.label;
  return acc;
}, {});

export const PRESETS = [
  "transhumanism agenda in actors",
  "occult symbolism in award show performances",
  "alchemical motifs in technology branding",
  "predictive programming in disaster films",
  "the sacred feminine in pop music videos",
  "the all-seeing eye in corporate logos",
];