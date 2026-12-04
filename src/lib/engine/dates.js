// Exact calendar arithmetic on the proleptic Gregorian calendar.
// Pure functions, no imports, so the test runner (node --test) can load this file directly.

const DATE_RE = /^(-?\d{1,4})-(\d{2})-(\d{2})$/;

export function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y, m) {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

export function daysInYear(y) {
  return isLeapYear(y) ? 366 : 365;
}

// "2026-08-16" -> { y, m, d }. Returns null for anything that is not a real calendar day.
export function parseDate(text) {
  if (typeof text !== "string") return null;
  const match = text.trim().match(DATE_RE);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

export function formatDate({ y, m, d }) {
  const year = y < 0 ? `-${String(-y).padStart(4, "0")}` : String(y).padStart(4, "0");
  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// Days since 1970-01-01 (Howard Hinnant's days_from_civil). Works for negative years.
export function toDayNumber({ y, m, d }) {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function fromDayNumber(n) {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return { y: era * 400 + yoe + (m <= 2 ? 1 : 0), m, d };
}

export function diffDays(a, b) {
  return toDayNumber(b) - toDayNumber(a);
}

// 0 = Sunday ... 6 = Saturday
export function dayOfWeek(date) {
  return (((toDayNumber(date) + 4) % 7) + 7) % 7;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function dayOfYear(date) {
  return toDayNumber(date) - toDayNumber({ y: date.y, m: 1, d: 1 }) + 1;
}

export function daysLeftInYear(date) {
  return daysInYear(date.y) - dayOfYear(date);
}

// Exact spans only. A span in years exists only when month and day match exactly
// (33 years and 4 days is not 33 years). Months need the same day of the month.
// Weeks need a whole number of weeks. Days always exist.
export function exactSpans(a, b) {
  let from = a;
  let to = b;
  if (toDayNumber(b) < toDayNumber(a)) {
    from = b;
    to = a;
  }
  const days = diffDays(from, to);
  const spans = { days };
  if (days > 0 && days % 7 === 0) spans.weeks = days / 7;
  if (from.d === to.d) {
    const months = (to.y - from.y) * 12 + (to.m - from.m);
    if (months > 0) spans.months = months;
    if (from.m === to.m && to.y > from.y) spans.years = to.y - from.y;
  }
  return spans;
}

// Completed years between a birth date and a later date: the age someone was on that day.
export function completedYears(birth, on) {
  let years = on.y - birth.y;
  if (on.m < birth.m || (on.m === birth.m && on.d < birth.d)) years -= 1;
  return years;
}

function digitSum(n) {
  return String(Math.abs(n))
    .split("")
    .reduce((sum, ch) => sum + Number(ch), 0);
}

// Ways people turn a single date into a number. Each one is a separate method, so the
// chance check counts every method that was tried.
export const DATE_NUMBER_METHODS = [
  {
    key: "md_concat",
    label: "Month and day written together",
    compute: ({ m, d }) => Number(`${m}${d}`),
    explain: ({ m, d }) => `${m}/${d} written as ${m}${d}`,
  },
  {
    key: "md_sum",
    label: "Month + day",
    compute: ({ m, d }) => m + d,
    explain: ({ m, d }) => `${m} + ${d} = ${m + d}`,
  },
  {
    key: "mdyy_sum",
    label: "Month + day + two-digit year",
    compute: ({ y, m, d }) => m + d + (Math.abs(y) % 100),
    explain: ({ y, m, d }) => `${m} + ${d} + ${Math.abs(y) % 100} = ${m + d + (Math.abs(y) % 100)}`,
  },
  {
    key: "mdy_split",
    label: "Month + day + both halves of the year",
    compute: ({ y, m, d }) => m + d + Math.floor(Math.abs(y) / 100) + (Math.abs(y) % 100),
    explain: ({ y, m, d }) => {
      const hi = Math.floor(Math.abs(y) / 100);
      const lo = Math.abs(y) % 100;
      return `${m} + ${d} + ${hi} + ${lo} = ${m + d + hi + lo}`;
    },
  },
  {
    key: "digit_sum",
    label: "Sum of every digit in the date",
    compute: ({ y, m, d }) => digitSum(m) + digitSum(d) + digitSum(y),
    explain: ({ y, m, d }) => {
      const digits = `${m}${d}${Math.abs(y)}`.split("");
      return `${digits.join(" + ")} = ${digitSum(m) + digitSum(d) + digitSum(y)}`;
    },
  },
  {
    key: "day_of_year",
    label: "Day of the year",
    compute: (date) => dayOfYear(date),
    explain: (date) => `day ${dayOfYear(date)} of ${daysInYear(date.y)}`,
  },
  {
    key: "days_left",
    label: "Days left in the year",
    compute: (date) => daysLeftInYear(date),
    explain: (date) => `${daysLeftInYear(date)} days left in the year`,
  },
];
