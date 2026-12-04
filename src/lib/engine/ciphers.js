// Name-to-number ciphers on the 26-letter English alphabet. Pure functions, no imports.
// Hebrew and Greek isopsephy need transliteration and arrive in a later phase.

const A = "a".charCodeAt(0);

function ordinal(ch) {
  return ch.charCodeAt(0) - A + 1;
}

function reduce(n) {
  return ((n - 1) % 9) + 1;
}

const JEWISH = {
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9,
  k: 10, l: 20, m: 30, n: 40, o: 50, p: 60, q: 70, r: 80, s: 90,
  t: 100, u: 200, x: 300, y: 400, z: 500, j: 600, v: 700, w: 900,
};

export const CIPHERS = [
  {
    key: "english_ordinal",
    label: "English Ordinal",
    rule: "a=1, b=2 … z=26",
    value: (ch) => ordinal(ch),
  },
  {
    key: "full_reduction",
    label: "Full Reduction",
    rule: "a=1 … i=9, j=1 … r=9, s=1 … z=8",
    value: (ch) => reduce(ordinal(ch)),
  },
  {
    key: "reverse_ordinal",
    label: "Reverse Ordinal",
    rule: "z=1, y=2 … a=26",
    value: (ch) => 27 - ordinal(ch),
  },
  {
    key: "reverse_reduction",
    label: "Reverse Reduction",
    rule: "z=1 … r=9, q=1 … i=9, h=1 … a=8",
    value: (ch) => reduce(27 - ordinal(ch)),
  },
  {
    key: "sumerian",
    label: "Sumerian",
    rule: "English Ordinal × 6: a=6 … z=156",
    value: (ch) => ordinal(ch) * 6,
  },
  {
    key: "reverse_sumerian",
    label: "Reverse Sumerian",
    rule: "Reverse Ordinal × 6: z=6 … a=156",
    value: (ch) => (27 - ordinal(ch)) * 6,
  },
  {
    key: "jewish",
    label: "Jewish (English)",
    rule: "a=1 … i=9, k=10 … s=90, t=100 … z=500, j=600, v=700, w=900",
    value: (ch) => JEWISH[ch] || 0,
  },
];

export const CIPHER_KEYS = CIPHERS.map((cipher) => cipher.key);

export function cipherByKey(key) {
  return CIPHERS.find((cipher) => cipher.key === key) || null;
}

// Lowercase, strip accents, keep only a-z.
export function letters(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .split("");
}

export function cipherValue(text, key) {
  const cipher = cipherByKey(key);
  if (!cipher) return 0;
  return letters(text).reduce((sum, ch) => sum + cipher.value(ch), 0);
}

// "Hayden Panettiere" -> "8 + 1 + 25 + … = 186": the working, letter by letter.
export function cipherWorking(text, key) {
  const cipher = cipherByKey(key);
  if (!cipher) return "";
  const parts = letters(text).map((ch) => cipher.value(ch));
  return `${parts.join(" + ")} = ${parts.reduce((a, b) => a + b, 0)}`;
}

// Initials as alphabet positions: "Hayden Panettiere" -> [8, 16].
export function initialPositions(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map((word) => ordinal(word[0]));
}
