// Fixed-date calendar markers and weekday checks. Pure, no imports except the date helpers.
// Every marker carries the page that documents its date. Moveable feasts (Easter), moon
// phases, eclipses and solstices need astronomy tables and arrive in phase 3.

import { dayOfWeek } from "./dates.js";

export const MARKERS = [
  { key: "new_year", m: 1, d: 1, label: "New Year's Day", tradition: "Civil calendar", source: "https://en.wikipedia.org/wiki/New_Year%27s_Day" },
  { key: "epiphany", m: 1, d: 6, label: "Epiphany", tradition: "Christian", source: "https://en.wikipedia.org/wiki/Epiphany_(holiday)" },
  { key: "imbolc", m: 2, d: 1, label: "Imbolc", tradition: "Gaelic / neopagan", source: "https://en.wikipedia.org/wiki/Imbolc" },
  { key: "candlemas", m: 2, d: 2, label: "Candlemas", tradition: "Christian", source: "https://en.wikipedia.org/wiki/Candlemas" },
  { key: "walpurgis", m: 4, d: 30, label: "Walpurgis Night", tradition: "European folk", source: "https://en.wikipedia.org/wiki/Walpurgis_Night" },
  { key: "beltane", m: 5, d: 1, label: "Beltane / May Day", tradition: "Gaelic / neopagan", source: "https://en.wikipedia.org/wiki/Beltane" },
  { key: "st_john_baptist", m: 6, d: 24, label: "St John the Baptist's Day", tradition: "Christian; Masonic feast day", source: "https://en.wikipedia.org/wiki/Nativity_of_John_the_Baptist" },
  { key: "lammas", m: 8, d: 1, label: "Lammas / Lughnasadh", tradition: "Christian / Gaelic", source: "https://en.wikipedia.org/wiki/Lammas" },
  { key: "michaelmas", m: 9, d: 29, label: "Michaelmas", tradition: "Christian", source: "https://en.wikipedia.org/wiki/Michaelmas" },
  { key: "samhain", m: 10, d: 31, label: "Halloween / Samhain eve", tradition: "Christian / Gaelic", source: "https://en.wikipedia.org/wiki/Halloween" },
  { key: "all_saints", m: 11, d: 1, label: "All Saints' Day / Samhain", tradition: "Christian / Gaelic", source: "https://en.wikipedia.org/wiki/All_Saints%27_Day" },
  { key: "guy_fawkes", m: 11, d: 5, label: "Guy Fawkes Night", tradition: "British", source: "https://en.wikipedia.org/wiki/Guy_Fawkes_Night" },
  { key: "christmas", m: 12, d: 25, label: "Christmas Day", tradition: "Christian", source: "https://en.wikipedia.org/wiki/Christmas" },
  { key: "st_john_evangelist", m: 12, d: 27, label: "St John the Evangelist's Day", tradition: "Christian; Masonic feast day", source: "https://en.wikipedia.org/wiki/Feast_of_Saint_John_the_Evangelist" },
];

const FRIDAY_13 = {
  key: "friday_13",
  label: "Friday the 13th",
  tradition: "Western superstition",
  source: "https://en.wikipedia.org/wiki/Friday_the_13th",
};

// Every marker a date falls on.
export function markersOn(date) {
  const found = MARKERS.filter((marker) => marker.m === date.m && marker.d === date.d);
  if (date.d === 13 && dayOfWeek(date) === 5) found.push(FRIDAY_13);
  return found;
}

export function markerCount() {
  return MARKERS.length + 1;
}
