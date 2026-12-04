import { analyze, FAMILIES, CHANCE_THRESHOLD } from "@/lib/engine/analyze";
import { CIPHERS, CIPHER_KEYS } from "@/lib/engine/ciphers";

export { FAMILIES, CIPHERS, CIPHER_KEYS, CHANCE_THRESHOLD };

// Numbers typed in the question that look like things to test: "find 33s and 47s" -> [33, 47].
// Four-digit years (1000-2100) and decimals are left out; the user can edit the list.
export function suggestTargets(query) {
  const found = [];
  for (const match of String(query || "").matchAll(/(?<![\d.])(\d{1,5})(?![\d.])/g)) {
    const n = Number(match[1]);
    if (n >= 1000 && n <= 2100) continue;
    if (n > 0 && !found.includes(n)) found.push(n);
  }
  return found.slice(0, 8);
}

export function parseTargets(text) {
  return [...new Set(String(text || "").split(/[^\d]+/).filter(Boolean).map(Number))]
    .filter((n) => n > 0 && n < 100000)
    .slice(0, 12);
}

// Run the engine and shape the result as Report entity fields. Yields to the browser first
// so the progress message can paint before the simulation runs.
export async function runEngine({ facts, targets, ciphers }) {
  await new Promise((resolve) => setTimeout(resolve, 30));
  const result = analyze({ facts, targets, ciphers });
  return {
    targets: result.targets,
    ciphers: result.ciphers,
    patterns: result.patterns,
    groups: result.groups,
    stats: result.stats,
    engine_version: result.engine_version,
    confirmed_count: result.stats.confirmed,
    pattern_count: result.patterns.length,
  };
}

export function percent(x) {
  if (x === null || x === undefined) return "—";
  if (x === 0) return "0%";
  if (x < 0.001) return "under 0.1%";
  if (x < 0.01) return `${(x * 100).toFixed(1)}%`;
  return `${Math.round(x * 100)}%`;
}

export function oneIn(x) {
  if (!x) return "";
  const n = Math.round(1 / x);
  return n <= 1 ? "almost always" : `about 1 in ${n.toLocaleString()}`;
}

export function groupLabel(group) {
  const family = FAMILIES[group.family]?.label || group.family;
  return group.target === null || group.target === undefined ? family : `${family} = ${group.target}`;
}

// Plain-words explanation of a group's chance check.
export function chanceSentence(group, stats) {
  if (!group || !group.observed) return "";
  const what = group.target === null || group.target === undefined
    ? "a calendar-day match"
    : `${group.observed === 1 ? "a" : group.observed} ${(FAMILIES[group.family]?.label || "match").toLowerCase()} match${group.observed === 1 ? "" : "es"} on ${group.target}`;
  const many = group.observed > 1 ? ` ${group.observed} or more` : " at least one";
  const runs = stats?.iterations || 0;
  const parts = [
    `Found ${what}. On ${runs.toLocaleString()} runs of random data the same size,${many} came up ${percent(group.p_raw)} of the time.`,
  ];
  if (group.family === "count") {
    parts.push("One matching reported figure is assumed to be why you searched this number, so it does not count as evidence; only extra matching figures do.");
  }
  if ((stats?.groups_tested || 1) > 1) {
    parts.push(`This search tested ${stats.groups_tested} kinds of match, so the result is adjusted for that: ${percent(group.p_adjusted)}.`);
  }
  parts.push(
    group.chance_pass
      ? `That is under 1 in 20, so it passes the chance check.`
      : `That is not under 1 in 20, so it fails the chance check: random data does this too often.`
  );
  return parts.join(" ");
}

export const STATUS = {
  verified: { label: "Verified", className: "text-emerald-400/90", dot: "bg-emerald-400/80" },
  unverified: { label: "Unverified", className: "text-amber-300/90", dot: "bg-amber-300/80" },
  conflicting: { label: "Conflicting", className: "text-rose-400/90", dot: "bg-rose-400/80" },
};

export const SOURCE_CHECK = {
  ok: "opened",
  blocked: "could not open (site refuses automated readers)",
  dead: "broken link",
};

export function factValue(fact) {
  if (!fact) return "";
  if (fact.kind === "date") return fact.date_precision && fact.date_precision !== "day" ? `${fact.date} (${fact.date_precision} only)` : fact.date;
  if (fact.kind === "name") return fact.text;
  return `${fact.value}${fact.unit ? ` ${fact.unit}` : ""}`;
}
