import test from "node:test";
import assert from "node:assert/strict";
import { parseDate, diffDays, dayOfWeek, exactSpans, completedYears, dayOfYear, fromDayNumber, toDayNumber } from "../src/lib/engine/dates.js";
import { cipherValue, initialPositions } from "../src/lib/engine/ciphers.js";
import { markersOn } from "../src/lib/engine/calendar.js";
import { analyze, numbersFound, mulberry32 } from "../src/lib/engine/analyze.js";

const d = (s) => parseDate(s);

test("parseDate rejects impossible days", () => {
  assert.equal(parseDate("2026-02-29"), null);
  assert.deepEqual(parseDate("2024-02-29"), { y: 2024, m: 2, d: 29 });
  assert.equal(parseDate("2026-13-01"), null);
  assert.equal(parseDate("August 16"), null);
});

test("day numbers round-trip, including BCE years", () => {
  for (const s of ["1970-01-01", "2000-02-29", "-0500-03-15", "1066-10-14", "2026-12-04"]) {
    const date = d(s);
    assert.deepEqual(fromDayNumber(toDayNumber(date)), date);
  }
  assert.equal(toDayNumber(d("1970-01-01")), 0);
});

test("differences and weekdays", () => {
  assert.equal(diffDays(d("2000-01-01"), d("2000-12-31")), 365);
  assert.equal(dayOfWeek(d("2001-09-11")), 2); // Tuesday
  assert.equal(dayOfWeek(d("1969-07-20")), 0); // Sunday
  assert.equal(dayOfYear(d("2024-12-31")), 366);
});

test("spans are exact only", () => {
  const s = exactSpans(d("1993-04-05"), d("2026-04-05"));
  assert.equal(s.years, 33);
  assert.equal(s.months, 396);
  const near = exactSpans(d("1993-04-05"), d("2026-04-09"));
  assert.equal(near.years, undefined, "33 years and 4 days is not 33 years");
  assert.equal(near.months, undefined);
  assert.equal(exactSpans(d("2026-06-24"), d("2026-08-10")).days, 47);
  assert.equal(exactSpans(d("2026-01-01"), d("2026-01-22")).weeks, 3);
});

test("completed years", () => {
  assert.equal(completedYears(d("1989-08-21"), d("2026-08-16")), 36);
  assert.equal(completedYears(d("1989-08-21"), d("2026-08-21")), 37);
});

test("ciphers", () => {
  assert.equal(cipherValue("abc", "english_ordinal"), 6);
  assert.equal(cipherValue("z", "reverse_ordinal"), 1);
  assert.equal(cipherValue("s", "full_reduction"), 1);
  assert.equal(cipherValue("abc", "sumerian"), 36);
  assert.equal(cipherValue("Café!", "english_ordinal"), cipherValue("cafe", "english_ordinal"));
  assert.deepEqual(initialPositions("Hayden Panettiere"), [8, 16]);
});

test("calendar markers", () => {
  assert.ok(markersOn(d("2026-11-13")).some((m) => m.key === "friday_13"));
  assert.ok(markersOn(d("1717-06-24")).some((m) => m.key === "st_john_baptist"));
  assert.equal(markersOn(d("2026-03-03")).length, 0);
});

const verified = (fact) => ({ status: "verified", sources: [], ...fact });

test("finds exact matches and shows the working", () => {
  const facts = [
    verified({ id: "f1", kind: "date", date: "1993-04-05", date_precision: "day", entity: "X", event_type: "start" }),
    verified({ id: "f2", kind: "date", date: "2026-04-05", date_precision: "day", entity: "X", event_type: "end" }),
    verified({ id: "f3", kind: "name", text: "abc" }),
  ];
  const result = analyze({ facts, targets: [33, 6], iterations: 200, seed: 1 });
  const span = result.patterns.find((p) => p.family === "span" && p.target === 33);
  assert.ok(span, "33-year span found");
  assert.match(span.working, /exactly 33 years/);
  assert.ok(result.patterns.some((p) => p.family === "cipher" && p.target === 6));
  assert.equal(span.checks.math, true);
});

test("unverified facts fail the facts check", () => {
  const facts = [
    verified({ id: "f1", kind: "date", date: "1993-04-05", date_precision: "day" }),
    { id: "f2", kind: "date", date: "2026-04-05", date_precision: "day", status: "unverified", sources: [] },
  ];
  const result = analyze({ facts, targets: [33], iterations: 200, seed: 2 });
  const span = result.patterns.find((p) => p.family === "span");
  assert.equal(span.checks.facts, false);
  assert.equal(span.verdict, "not_confirmed");
});

test("dates that are not day-precise are not matched", () => {
  const facts = [
    verified({ id: "f1", kind: "date", date: "1993-04-05", date_precision: "year" }),
    verified({ id: "f2", kind: "date", date: "2026-04-05", date_precision: "day" }),
  ];
  assert.equal(analyze({ facts, targets: [33], iterations: 50, seed: 3 }).patterns.length, 0);
});

test("same input gives the same report", () => {
  const facts = [
    verified({ id: "a", kind: "date", date: "2001-09-11", date_precision: "day" }),
    verified({ id: "b", kind: "date", date: "2026-08-16", date_precision: "day" }),
    verified({ id: "c", kind: "name", text: "Example Name" }),
  ];
  const one = analyze({ facts, targets: [11, 47], iterations: 300 });
  const two = analyze({ facts, targets: [11, 47], iterations: 300 });
  assert.deepEqual(one, two);
});

test("a big random data set rarely confirms anything (chance check works)", () => {
  // 30 random dates and 10 random names. Any confirmations here are false alarms; with a
  // 1-in-20 threshold and the correction, they should be rare across runs.
  let falseAlarms = 0;
  const runs = 20;
  for (let run = 0; run < runs; run += 1) {
    const rand = mulberry32(1000 + run);
    const facts = [];
    for (let i = 0; i < 30; i += 1) {
      const y = 1900 + Math.floor(rand() * 126);
      const m = 1 + Math.floor(rand() * 12);
      const day = 1 + Math.floor(rand() * 28);
      facts.push(verified({ id: `d${i}`, kind: "date", date: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`, date_precision: "day" }));
    }
    for (let i = 0; i < 10; i += 1) {
      facts.push(verified({ id: `n${i}`, kind: "name", text: Array.from({ length: 10 }, () => "etaoinshrdlu"[Math.floor(rand() * 12)]).join("") }));
    }
    const result = analyze({ facts, targets: [33, 47], iterations: 300 });
    if (result.stats.confirmed > 0) falseAlarms += 1;
  }
  assert.ok(falseAlarms <= 3, `too many false alarms: ${falseAlarms}/${runs}`);
});

test("numbersFound lists values without verdicts", () => {
  const facts = [
    verified({ id: "a", kind: "date", date: "2026-08-25", date_precision: "day" }),
    verified({ id: "c", kind: "name", text: "Ab" }),
  ];
  const found = numbersFound(facts);
  assert.equal(found.names[0].values.find((v) => v.cipher === "English Ordinal").value, 3);
  assert.equal(found.dates[0].values.find((v) => v.method === "Month and day written together").value, 825);
});

test("a single reported figure matching the asked number is not evidence", () => {
  const facts = [
    verified({ id: "a", kind: "number", value: 47 }),
    verified({ id: "b", kind: "date", date: "2026-08-10", date_precision: "day" }),
  ];
  const result = analyze({ facts, targets: [47], iterations: 300, seed: 4 });
  const hit = result.patterns.find((p) => p.family === "count");
  assert.ok(hit);
  assert.equal(hit.checks.chance, false);
});
