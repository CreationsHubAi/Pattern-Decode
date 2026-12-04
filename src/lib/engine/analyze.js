// The pattern engine: finds exact number matches in a set of facts, then runs the chance
// check by repeating the same search on random data of the same shape.
//
// Every result gets three yes/no checks:
//   1. Facts  - every fact in the match is verified (sourced)
//   2. Math   - the arithmetic is exact (the engine only produces exact matches, and shows its working)
//   3. Chance - random data of the same size rarely produces this many matches
// A match is CONFIRMED only when all three pass.
//
// Pure module: relative imports only, so `node --test` can run it without the app's build.

import { parseDate, formatDate, exactSpans, completedYears, daysInYear, fromDayNumber, toDayNumber, DATE_NUMBER_METHODS, WEEKDAYS, dayOfWeek } from "./dates.js";
import { CIPHERS, CIPHER_KEYS, cipherValue, cipherWorking, initialPositions } from "./ciphers.js";
import { markersOn, markerCount } from "./calendar.js";

export const ENGINE_VERSION = "1.0.0";
export const CHANCE_THRESHOLD = 0.05; // 1 in 20, fixed
export const DEFAULT_ITERATIONS = 2000;

export const FAMILIES = {
  span: { label: "Date span", blurb: "Exact time between two dated events" },
  age: { label: "Age at event", blurb: "Completed years from a birth to a later event" },
  date_number: { label: "Date number", blurb: "A single date turned into a number" },
  cipher: { label: "Name cipher", blurb: "A name turned into a number by a cipher" },
  initials: { label: "Initials", blurb: "Initials as alphabet positions" },
  count: { label: "Reported figure", blurb: "A number reported in the sources (deaths, money, magnitude)" },
  calendar: { label: "Calendar day", blurb: "An event falling on a fixed feast day or Friday the 13th" },
};

const SPAN_UNITS = ["years", "months", "weeks", "days"];

// ---------------------------------------------------------------------------
// Input preparation

// Pull the parts of each fact the engine can use. Facts without a usable value are skipped.
export function prepare(facts) {
  const dates = [];
  const names = [];
  const numbers = [];
  for (const fact of facts || []) {
    if (fact.kind === "date") {
      const date = fact.date_precision && fact.date_precision !== "day" ? null : parseDate(fact.date);
      if (date) dates.push({ id: fact.id, date, entity: fact.entity || "", event_type: fact.event_type || "event" });
    } else if (fact.kind === "name") {
      if (String(fact.text || "").replace(/[^a-z]/gi, "").length >= 2) names.push({ id: fact.id, text: fact.text });
    } else if (fact.kind === "number") {
      const value = Number(fact.value);
      if (Number.isFinite(value)) numbers.push({ id: fact.id, value });
    }
  }
  return { dates, names, numbers };
}

// Integer readings of a reported figure: 47 -> [47]; 7.4 -> [74] (digits without the point).
function numberReadings(value) {
  if (Number.isInteger(value)) return [{ method: "as reported", n: Math.abs(value) }];
  const digits = String(Math.abs(value)).replace(".", "").replace(/^0+/, "");
  return digits ? [{ method: "digits without the decimal point", n: Number(digits) }] : [];
}

// ---------------------------------------------------------------------------
// Match finding. `emit(groupKey, build)` is called for every match; `build()` makes the
// human-readable detail only when it is needed (the chance simulation skips it).

function findMatches(data, targets, cipherKeys, emit) {
  const targetSet = new Set(targets);
  const ciphers = CIPHERS.filter((cipher) => cipherKeys.includes(cipher.key));

  // Spans between every pair of dates.
  for (let i = 0; i < data.dates.length; i += 1) {
    for (let j = i + 1; j < data.dates.length; j += 1) {
      const a = data.dates[i];
      const b = data.dates[j];
      const spans = exactSpans(a.date, b.date);
      for (const unit of SPAN_UNITS) {
        const n = spans[unit];
        if (n !== undefined && targetSet.has(n)) {
          emit(`span:${n}`, () => {
            const [first, second] = toDayNumber(a.date) <= toDayNumber(b.date) ? [a, b] : [b, a];
            return {
              family: "span",
              target: n,
              method: `Exact ${unit}`,
              facts: [first.id, second.id],
              working: `${formatDate(first.date)} → ${formatDate(second.date)} = exactly ${n} ${unit}${unit === "days" ? "" : ` (${spans.days} days)`}`,
            };
          });
        }
      }
    }
  }

  // Age: a birth to any later event of the same person or thing.
  for (const birth of data.dates) {
    if (birth.event_type !== "birth" || !birth.entity) continue;
    for (const other of data.dates) {
      if (other === birth || other.entity !== birth.entity) continue;
      if (toDayNumber(other.date) <= toDayNumber(birth.date)) continue;
      const age = completedYears(birth.date, other.date);
      if (targetSet.has(age)) {
        emit(`age:${age}`, () => ({
          family: "age",
          target: age,
          method: "Completed years since birth",
          facts: [birth.id, other.id],
          working: `born ${formatDate(birth.date)}, aged ${age} on ${formatDate(other.date)}`,
        }));
      }
    }
  }

  // Single dates as numbers.
  for (const item of data.dates) {
    for (const method of DATE_NUMBER_METHODS) {
      const n = method.compute(item.date);
      if (targetSet.has(n)) {
        emit(`date_number:${n}`, () => ({
          family: "date_number",
          target: n,
          method: method.label,
          facts: [item.id],
          working: `${formatDate(item.date)}: ${method.explain(item.date)}`,
        }));
      }
    }
  }

  // Names through each cipher, plus initials.
  for (const item of data.names) {
    for (const cipher of ciphers) {
      const n = cipherValue(item.text, cipher.key);
      if (targetSet.has(n)) {
        emit(`cipher:${n}`, () => ({
          family: "cipher",
          target: n,
          method: `${cipher.label} (${cipher.rule})`,
          facts: [item.id],
          working: `"${item.text}": ${cipherWorking(item.text, cipher.key)}`,
        }));
      }
    }
    const positions = initialPositions(item.text);
    if (positions.length >= 2) {
      const joined = Number(positions.join(""));
      const sum = positions.reduce((s, p) => s + p, 0);
      for (const [n, how] of [
        [joined, `written together: ${positions.join("")}`],
        [sum, `added: ${positions.join(" + ")} = ${sum}`],
      ]) {
        if (targetSet.has(n)) {
          emit(`initials:${n}`, () => ({
            family: "initials",
            target: n,
            method: "Initials as alphabet positions",
            facts: [item.id],
            working: `"${item.text}": initials ${positions.join(", ")} ${how}`,
          }));
        }
      }
    }
  }

  // Reported figures.
  for (const item of data.numbers) {
    for (const reading of numberReadings(item.value)) {
      if (targetSet.has(reading.n)) {
        emit(`count:${reading.n}`, () => ({
          family: "count",
          target: reading.n,
          method: `Reported figure, ${reading.method}`,
          facts: [item.id],
          working: `reported ${item.value} → ${reading.n}`,
        }));
      }
    }
  }

  // Calendar markers (not tied to a target number).
  for (const item of data.dates) {
    for (const marker of markersOn(item.date)) {
      emit("calendar", () => ({
        family: "calendar",
        target: null,
        method: `${marker.label} (${marker.tradition})`,
        facts: [item.id],
        marker_source: marker.source,
        working: `${formatDate(item.date)} is ${marker.label}${marker.key === "friday_13" ? "" : ` (fixed date ${marker.m}/${marker.d})`}, a ${WEEKDAYS[dayOfWeek(item.date)]}`,
      }));
    }
  }
}

// Which (family, target) groups this data set can test at all. The chance correction
// counts every group tested, including the ones that found nothing.
export function testedGroups(data, targets, cipherKeys) {
  const groups = [];
  const births = data.dates.some((d) => d.event_type === "birth" && d.entity);
  for (const target of targets) {
    if (data.dates.length >= 2) groups.push(`span:${target}`);
    if (births && data.dates.length >= 2) groups.push(`age:${target}`);
    if (data.dates.length) groups.push(`date_number:${target}`);
    if (data.names.length && cipherKeys.length) groups.push(`cipher:${target}`);
    if (data.names.length) groups.push(`initials:${target}`);
    if (data.numbers.length) groups.push(`count:${target}`);
  }
  if (data.dates.length) groups.push("calendar");
  return groups;
}

// ---------------------------------------------------------------------------
// Random data of the same shape, for the chance check.

// Small, fast, seedable PRNG so a report can be reproduced exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// English letter frequencies (per cent), used to make random names that read like names.
const LETTER_FREQ = [
  ["e", 12.7], ["t", 9.1], ["a", 8.2], ["o", 7.5], ["i", 7.0], ["n", 6.7], ["s", 6.3], ["h", 6.1],
  ["r", 6.0], ["d", 4.3], ["l", 4.0], ["c", 2.8], ["u", 2.8], ["m", 2.4], ["w", 2.4], ["f", 2.2],
  ["g", 2.0], ["y", 2.0], ["p", 1.9], ["b", 1.5], ["v", 1.0], ["k", 0.8], ["j", 0.15], ["x", 0.15],
  ["q", 0.1], ["z", 0.07],
];
const FREQ_TOTAL = LETTER_FREQ.reduce((sum, [, f]) => sum + f, 0);

function randomLetter(rand) {
  let r = rand() * FREQ_TOTAL;
  for (const [ch, f] of LETTER_FREQ) {
    r -= f;
    if (r <= 0) return ch;
  }
  return "e";
}

function randomizeName(text, rand) {
  return String(text).replace(/[a-z]/gi, () => randomLetter(rand));
}

// Same year, random day of that year: keeps the rough timeline, randomises the exact days.
function randomizeDate(date, rand) {
  const start = toDayNumber({ y: date.y, m: 1, d: 1 });
  return fromDayNumber(start + Math.floor(rand() * daysInYear(date.y)));
}

// Same number of digits (and the same decimal places).
function randomizeNumber(value, rand) {
  const text = String(Math.abs(value));
  const [whole, frac = ""] = text.split(".");
  const lo = whole.length > 1 ? 10 ** (whole.length - 1) : 0;
  const hi = 10 ** whole.length - 1;
  const w = lo + Math.floor(rand() * (hi - lo + 1));
  if (!frac) return w;
  const f = Math.floor(rand() * 10 ** frac.length);
  return Number(`${w}.${String(f).padStart(frac.length, "0")}`);
}

function randomize(data, rand) {
  return {
    dates: data.dates.map((item) => ({ ...item, date: randomizeDate(item.date, rand) })),
    names: data.names.map((item) => ({ ...item, text: randomizeName(item.text, rand) })),
    numbers: data.numbers.map((item) => ({ ...item, value: randomizeNumber(item.value, rand) })),
  };
}

// ---------------------------------------------------------------------------
// Main entry point.

export function normalizeTargets(targets) {
  return [...new Set((targets || []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 100000))].sort((a, b) => a - b);
}

export function analyze({ facts, targets, ciphers, iterations = DEFAULT_ITERATIONS, seed }) {
  const cipherKeys = (ciphers && ciphers.length ? ciphers : CIPHER_KEYS).filter((key) => CIPHER_KEYS.includes(key));
  const numbers = normalizeTargets(targets);
  const data = prepare(facts);
  const byId = new Map((facts || []).map((fact) => [fact.id, fact]));

  // 1. Observed matches.
  const matches = [];
  const observed = new Map();
  findMatches(data, numbers, cipherKeys, (group, build) => {
    const detail = build();
    matches.push({ group, ...detail });
    observed.set(group, (observed.get(group) || 0) + 1);
  });

  // 2. Chance: how often random data of the same shape gives at least as many matches in
  //    each group. Groups with no observed match are still counted in the correction.
  const groups = testedGroups(data, numbers, cipherKeys);
  const runSeed = seed ?? hashSeed(JSON.stringify({ facts: (facts || []).map((f) => f.id), numbers, cipherKeys }));
  const rand = mulberry32(runSeed);
  const atLeast = new Map(groups.map((g) => [g, 0]));
  const everHit = new Map(groups.map((g) => [g, 0]));
  for (let i = 0; i < iterations; i += 1) {
    const counts = new Map();
    findMatches(randomize(data, rand), numbers, cipherKeys, (group) => {
      counts.set(group, (counts.get(group) || 0) + 1);
    });
    for (const group of groups) {
      const c = counts.get(group) || 0;
      if (c > 0) everHit.set(group, everHit.get(group) + 1);
      const need = observed.get(group) || 0;
      // A reported figure equal to the number you asked about is usually why you asked
      // (search "47" because the news said 47 dead). That one match is assumed, not
      // evidence: random data gets it for free, so only extra matching figures count.
      const free = group.startsWith("count:") ? 1 : 0;
      if (need > 0 && c + free >= need) atLeast.set(group, atLeast.get(group) + 1);
    }
  }

  const correction = Math.max(1, groups.length);
  const groupResults = groups.map((group) => {
    const count = observed.get(group) || 0;
    const [family, target] = group.split(":");
    const rawP = count > 0 ? (atLeast.get(group) + 1) / (iterations + 1) : null;
    const adjustedP = rawP === null ? null : Math.min(1, rawP * correction);
    return {
      group,
      family,
      target: target === undefined ? null : Number(target),
      observed: count,
      random_rate: everHit.get(group) / iterations, // how often random data finds at least one
      p_raw: rawP,
      p_adjusted: adjustedP,
      chance_pass: adjustedP !== null && adjustedP < CHANCE_THRESHOLD,
    };
  });
  const groupMap = new Map(groupResults.map((g) => [g.group, g]));

  // 3. Verdicts on each match.
  const patterns = matches.map((match, index) => {
    const involved = match.facts.map((id) => byId.get(id)).filter(Boolean);
    const factsPass = involved.length === match.facts.length && involved.every((fact) => fact.status === "verified");
    const group = groupMap.get(match.group);
    const chancePass = Boolean(group?.chance_pass);
    return {
      id: `p${index + 1}`,
      ...match,
      checks: { facts: factsPass, math: true, chance: chancePass },
      verdict: factsPass && chancePass ? "confirmed" : "not_confirmed",
      failed: [!factsPass && "facts", !chancePass && "chance"].filter(Boolean),
    };
  });

  patterns.sort((a, b) => {
    if (a.verdict !== b.verdict) return a.verdict === "confirmed" ? -1 : 1;
    const pa = groupMap.get(a.group)?.p_adjusted ?? 1;
    const pb = groupMap.get(b.group)?.p_adjusted ?? 1;
    return pa - pb;
  });

  return {
    engine_version: ENGINE_VERSION,
    targets: numbers,
    ciphers: cipherKeys,
    patterns,
    groups: groupResults,
    stats: {
      iterations,
      seed: runSeed,
      threshold: CHANCE_THRESHOLD,
      groups_tested: groups.length,
      dates_used: data.dates.length,
      names_used: data.names.length,
      numbers_used: data.numbers.length,
      calendar_markers: markerCount(),
      confirmed: patterns.filter((p) => p.verdict === "confirmed").length,
      not_confirmed: patterns.filter((p) => p.verdict !== "confirmed").length,
    },
  };
}

// ---------------------------------------------------------------------------
// "Numbers found": every value the engine can compute, for browsing when no numbers were
// named. Informational only; nothing here counts toward a verdict.

export function numbersFound(facts, cipherKeys = CIPHER_KEYS) {
  const data = prepare(facts);
  const names = data.names.map((item) => ({
    fact: item.id,
    text: item.text,
    values: CIPHERS.filter((c) => cipherKeys.includes(c.key)).map((c) => ({ cipher: c.label, value: cipherValue(item.text, c.key) })),
    initials: initialPositions(item.text),
  }));
  const dates = data.dates.map((item) => ({
    fact: item.id,
    date: formatDate(item.date),
    weekday: WEEKDAYS[dayOfWeek(item.date)],
    values: DATE_NUMBER_METHODS.map((m) => ({ method: m.label, value: m.compute(item.date) })),
  }));
  const spans = [];
  for (let i = 0; i < data.dates.length; i += 1) {
    for (let j = i + 1; j < data.dates.length; j += 1) {
      const a = data.dates[i];
      const b = data.dates[j];
      const s = exactSpans(a.date, b.date);
      const [first, second] = toDayNumber(a.date) <= toDayNumber(b.date) ? [a, b] : [b, a];
      spans.push({ from: first.id, to: second.id, ...s });
    }
  }
  spans.sort((x, y) => x.days - y.days);
  return { names, dates, spans: spans.slice(0, 300), numbers: data.numbers.map((n) => ({ fact: n.id, value: n.value })) };
}
