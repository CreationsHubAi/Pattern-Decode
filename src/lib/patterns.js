// Gematria and date numerology, worked out the standard way. These are pattern observations: a
// shared number is not a source, and nothing here changes where a claim stands.

export const CIPHERS = [
  { id: "ordinal", label: "Ordinal", how: "A=1, B=2 … Z=26, added up." },
  { id: "reduction", label: "Reduction", how: "Each letter's ordinal value reduced to a single digit (J=1, K=2 … S=1), added up." },
  { id: "reverse", label: "Reverse ordinal", how: "Z=1, Y=2 … A=26, added up." },
  { id: "reverse_reduction", label: "Reverse reduction", how: "Each letter's reverse value reduced to a single digit, added up." },
];

export const DATE_METHODS = [
  { id: "full", label: "Month + day + century + year", how: "5/1/1897 → 5 + 1 + 18 + 97." },
  { id: "short", label: "Month + day + year", how: "5/1/1897 → 5 + 1 + 97." },
  { id: "digits", label: "Every digit", how: "5/1/1897 → 5 + 1 + 1 + 8 + 9 + 7." },
  { id: "day_of_year", label: "Day of the year", how: "Days from 1 January, counting it as day 1." },
  { id: "days_left", label: "Days left in the year", how: "Days from the date to 31 December." },
];

const single = (n) => {
  let value = n;
  while (value > 9) value = String(value).split("").reduce((sum, d) => sum + Number(d), 0);
  return value;
};

export function gematria(text) {
  const letters = String(text ?? "").normalize("NFKD").toLowerCase().replace(/[^a-z]/g, "");
  if (!letters) return null;
  const out = { ordinal: 0, reduction: 0, reverse: 0, reverse_reduction: 0 };
  for (const letter of letters) {
    const n = letter.charCodeAt(0) - 96;
    out.ordinal += n;
    out.reduction += single(n);
    out.reverse += 27 - n;
    out.reverse_reduction += single(27 - n);
  }
  return out;
}

// A full date only: YYYY-MM-DD. A bare year or month has no day to count.
export function parseDate(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { year, month, day, date };
}

const digitSum = (n) => String(n).split("").reduce((sum, d) => sum + Number(d), 0);

export function dateNumbers(value) {
  const parsed = parseDate(value);
  if (!parsed) return null;
  const { year, month, day, date } = parsed;
  const start = Date.UTC(year, 0, 1);
  const dayOfYear = Math.round((date.getTime() - start) / 86400000) + 1;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return {
    full: month + day + Math.floor(year / 100) + (year % 100),
    short: month + day + (year % 100),
    digits: digitSum(month) + digitSum(day) + digitSum(year),
    day_of_year: dayOfYear,
    days_left: (leap ? 366 : 365) - dayOfYear,
  };
}

// Whole days between two full dates, for "X days apart" observations.
export function daysBetween(a, b) {
  const from = parseDate(a);
  const to = parseDate(b);
  if (!from || !to) return null;
  return Math.abs(Math.round((to.date.getTime() - from.date.getTime()) / 86400000));
}

// Every number each item produces. An item is { id, label, kind: "name" | "date", date? }.
export function numbersOf(item) {
  if (item.kind === "date") {
    const numbers = dateNumbers(item.date);
    return numbers ? DATE_METHODS.map((m) => ({ method: m.id, methodLabel: m.label, value: numbers[m.id] })) : [];
  }
  const values = gematria(item.label);
  return values ? CIPHERS.map((c) => ({ method: c.id, methodLabel: c.label, value: values[c.id] })) : [];
}

// Numbers that two or more different items arrive at, most widely shared first.
export function findMatches(items, { min = 10 } = {}) {
  const byValue = new Map();
  for (const item of items) {
    for (const hit of numbersOf(item)) {
      if (hit.value < min) continue;
      if (!byValue.has(hit.value)) byValue.set(hit.value, []);
      byValue.get(hit.value).push({ id: item.id, label: item.label, kind: item.kind, method: hit.method, methodLabel: hit.methodLabel });
    }
  }
  return [...byValue.entries()]
    .map(([value, hits]) => ({ value, items: hits, count: new Set(hits.map((h) => h.id)).size }))
    .filter((match) => match.count >= 2)
    .sort((a, b) => b.count - a.count || a.value - b.value);
}

// The names and dates of a topic that patterns can be looked for in.
export function patternItems(topic, extra = []) {
  const items = [
    ...(topic.entities || []).map((e) => ({ id: e.id, label: e.label, kind: "name", type: e.type })),
    ...(topic.events || []).filter((e) => parseDate(e.date)).map((e) => ({ id: e.id, label: e.title, kind: "date", date: e.date })),
    ...extra.map((phrase, i) => ({ id: `mine${i}`, label: phrase, kind: "name", type: "mine" })),
  ];
  return items;
}
