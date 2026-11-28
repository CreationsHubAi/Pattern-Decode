export const VERDICT_LEVELS = {
  no_resemblance: {
    label: "No shared features",
    className: "text-muted-foreground/60",
    blurb: "The branding and the documented symbols share nothing specific.",
  },
  generic_motif: {
    label: "Generic motif",
    className: "text-muted-foreground/80",
    blurb: "Only shapes and devices that unrelated brands use constantly.",
  },
  visual_echo: {
    label: "Visual echo",
    className: "text-primary/80",
    blurb: "Specific features recur, without any shared context or use.",
  },
  notable_overlap: {
    label: "Notable overlap",
    className: "text-primary",
    blurb: "Several specific features coincide in the same arrangement.",
  },
};

export function verdictMeta(level) {
  return VERDICT_LEVELS[level] || null;
}