// The rules of a topic, kept free of network and SDK calls so they can be tested on their own
// (tests/topic.test.mjs). Everything the model returns passes through here: what it says about a
// source is checked, and a claim's standing is worked out from its sources, never taken on trust.

export const LENSES = ['any', 'state', 'deaths', 'science', 'space', 'societies', 'history', 'media'];
// Where a claim stands today. It moves whenever a source is added.
export const STANDINGS = ['established', 'conflicted', 'rejected', 'lead'];
// A claim is either one the theory makes or one from the established account.
export const CLAIM_ROLES = ['theory', 'record'];
export const DOC_KINDS = [
  'primary', 'official', 'court', 'academic', 'news', 'ngo', 'reference', 'commentary', 'social', 'upload',
];
export const ENTITY_TYPES = ['person', 'institution', 'event', 'place', 'work', 'symbol', 'concept'];
export const FOOTAGE = ['verified', 'reported', 'unverified'];

// Opinion and social posts can start a lead, but they never count towards a standing.
export const WEAK_KINDS = ['commentary', 'social'];

export const LENS_TEXT: Record<string, string> = {
  any: 'any conspiracy theory where checkable evidence exists',
  state: 'government and intelligence: covert programmes, false flags, surveillance and cover-ups, tested against declassified files, congressional and parliamentary inquiries, court rulings, audits and inspector-general reports',
  deaths: 'assassinations and disputed deaths: autopsy and forensic reports, commission and inquest findings, court records, witness testimony and the files released since',
  science: 'science, medicine and technology: published studies, regulator and trial records, patents, company documents disclosed in court, and the findings of scientific bodies',
  space: 'space, UFOs and unexplained phenomena: mission records, telemetry and samples, independent tracking by other countries, official UAP reports and declassified project files',
  societies: 'secret societies and elite networks: published texts, membership and attendance records, leaked or released minutes, and what historians have documented about their real influence',
  history: 'hidden or rewritten history: building records, guidebooks, maps, census and newspaper archives from the time, compared with later accounts',
  media: 'staged events, propaganda and media manipulation: how a story was reported, corrected, dropped or contradicted across outlets, and what footage analysis and official inquiries found',
};

export function text(value: unknown, limit: number): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

export function list(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

export function oneOf(value: unknown, allowed: string[], fallback: string): string {
  return allowed.includes(String(value)) ? String(value) : fallback;
}

// Public web addresses only: the backend opens these, so no local or numeric hosts.
export function safeUrl(value: unknown): string {
  try {
    const url = new URL(String(value || '').trim());
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return '';
    const host = url.hostname.toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z][a-z0-9-]*[a-z0-9]$/.test(host)) return '';
    if (/(^|\.)(localhost|local|internal|localdomain)$/.test(host)) return '';
    return url.toString().slice(0, 700);
  } catch {
    return '';
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^(www|m|en)\./, '');
  } catch {
    return '';
  }
}

// One page is one source, however its address is written.
export function urlKey(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/[#?].*$/, (m) => (m[0] === '?' ? m.replace(/#.*/, '') : '')).replace(/\/$/, '').toLowerCase();
}

export function slugify(value: unknown): string {
  return normalize(value).split(' ').filter(Boolean).slice(0, 9).join('-').slice(0, 70) || 'topic';
}

// "1953-04-13", "April 1953", "c. 1897" all sort by what they contain. 0 means undated.
export function dateKey(value: unknown): number {
  const raw = String(value ?? '');
  const iso = raw.match(/(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
  if (iso) return Number(iso[1]) * 10000 + Number(iso[2]) * 100 + Number(iso[3] || 0);
  const year = raw.match(/\b(1\d{3}|20\d{2})\b/);
  if (!year) return 0;
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const month = months.findIndex((m) => raw.toLowerCase().includes(m)) + 1;
  const day = month ? Number(raw.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b(?!\d)/)?.[1] || 0) : 0;
  return Number(year[1]) * 10000 + month * 100 + (day <= 31 ? day : 0);
}

// ---- Quotes ------------------------------------------------------------------------------

// Letters and digits only, so curly quotes, line breaks and hyphenation don't hide a match.
export function normalize(value: unknown): string {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u00ad]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// A quote with an ellipsis is checked piece by piece, in order.
export function quoteFound(quote: string, page: string): boolean {
  const haystack = ` ${normalize(page)} `;
  const pieces = String(quote || '').split(/\.{3,}|…|\[[^\]]*\]/).map(normalize).filter(Boolean);
  if (!pieces.length || pieces.join(' ').length < 12) return false;
  let from = 0;
  for (const piece of pieces) {
    const at = haystack.indexOf(` ${piece} `, from);
    if (at < 0) return false;
    from = at + piece.length;
  }
  return true;
}

export function htmlToText(html: string): string {
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return String(html || '')
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(a|b|i|em|strong|span|sup|sub|mark|u|small|abbr|cite|q)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, code) => {
      const point = parseInt(code, hex ? 16 : 10);
      return point > 0 && point < 0x110000 ? String.fromCodePoint(point) : ' ';
    })
    .replace(/&([a-z]+);/gi, (whole, name) => entities[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, ' ');
}

// Excerpts of a long scanned text around the search words, best (most distinct words) first.
export function excerpts(body: string, words: string[], max = 4, width = 420, minScore = 1): string[] {
  const source = String(body || '').replace(/\s+/g, ' ');
  const lower = source.toLowerCase();
  const terms = [...new Set(words.map((w) => w.toLowerCase().trim()).filter((w) => w.length > 3))];
  const hits: { at: number; score: number }[] = [];
  for (const term of terms) {
    let at = lower.indexOf(term);
    for (let n = 0; at >= 0 && n < 60; n += 1) {
      const start = Math.max(0, at - width / 2);
      const window = lower.slice(start, start + width);
      const score = terms.filter((t) => window.includes(t)).length;
      if (score >= Math.min(minScore, terms.length)) hits.push({ at: start, score });
      at = lower.indexOf(term, at + term.length);
    }
  }
  hits.sort((a, b) => b.score - a.score || a.at - b.at);
  const taken: number[] = [];
  for (const hit of hits) {
    if (taken.length >= max) break;
    if (taken.every((at) => Math.abs(at - hit.at) > width)) taken.push(hit.at);
  }
  return taken
    .sort((a, b) => a - b)
    .map((at) => {
      const piece = source.slice(at, at + width);
      const has = (part: string) => terms.some((t) => part.toLowerCase().includes(t));
      // Start and end on a sentence where one falls in the outer thirds and no search word
      // would be lost; otherwise on a word.
      const third = Math.floor(width / 3);
      const starts = [...piece.slice(0, third).matchAll(/[.!?] (?=[A-Z"'])/g)];
      let first = at === 0 ? 0 : piece.indexOf(' ') + 1;
      if (starts.length) {
        const cut = (starts[starts.length - 1].index as number) + 2;
        if (!has(piece.slice(0, cut))) first = cut;
      }
      const ends = [...piece.slice(2 * third).matchAll(/[.!?] (?=[A-Z"'])/g)];
      let last = at + width >= source.length ? piece.length : piece.lastIndexOf(' ');
      for (const end of ends.reverse()) {
        const cut = 2 * third + (end.index as number) + 1;
        if (!has(piece.slice(cut))) last = cut;
      }
      return piece.slice(first, last).trim();
    });
}

// ---- Documents and footage ---------------------------------------------------------------

// Merge what the searches found into one numbered list; the same page found twice is one source.
export function mergeDocuments(groups: any[][], limit = 30): any[] {
  const byKey = new Map<string, any>();
  // Take from each search in turn, so the case against is never crowded out by the case for.
  const longest = Math.max(0, ...groups.map((group) => list(group).length));
  for (let i = 0; i < longest; i += 1) {
    for (const group of groups) {
      const raw = list(group)[i];
      if (!raw) continue;
      const origin = oneOf(raw.origin, ['web', 'archive', 'contributed'], 'web');
      const url = safeUrl(raw.url);
      const title = text(raw.title, 200);
      if (!title || !url) continue;
      const key = urlKey(url);
      const passages = list(raw.passages)
        .map((p) => (typeof p === 'string' ? { text: p } : p))
        .map((p) => ({
          text: text(p?.text, 600),
          locator: text(p?.locator, 80),
          check: origin === 'web' ? 'unchecked' : oneOf(p?.check, ['found', 'not_found', 'unchecked'], 'unchecked'),
        }))
        .filter((p) => p.text);
      const known = byKey.get(key);
      if (known) {
        for (const passage of passages) {
          if (known.passages.length < 6 && !known.passages.some((p: any) => normalize(p.text) === normalize(passage.text))) {
            known.passages.push(passage);
          }
        }
        continue;
      }
      if (byKey.size >= limit) continue;
      byKey.set(key, {
        id: `d${byKey.size + 1}`,
        title,
        author: text(raw.author, 160),
        date: text(raw.date, 40),
        kind: origin === 'contributed' ? 'upload' : oneOf(raw.kind, DOC_KINDS.slice(0, -1), 'reference'),
        origin,
        url,
        status: origin === 'web' ? 'unchecked' : 'ok',
        passages: passages.slice(0, 6),
      });
    }
  }
  return [...byKey.values()];
}

export function videoRef(url: string): { provider: string; id: string } {
  try {
    const u = new URL(url);
    const host = hostOf(url);
    if (host === 'youtu.be') return { provider: 'youtube', id: idOr(u.pathname.split('/')[1]) };
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
      const path = u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/);
      return { provider: 'youtube', id: idOr(u.searchParams.get('v') || path?.[1]) };
    }
    if (host === 'archive.org') {
      const path = u.pathname.match(/^\/(?:details|embed)\/([A-Za-z0-9._-]+)/);
      return { provider: 'archive', id: path?.[1] || '' };
    }
    if (host === 'commons.wikimedia.org') {
      const path = u.pathname.match(/^\/wiki\/(File:.+)$/);
      return { provider: 'commons', id: path ? decodeURIComponent(path[1]) : '' };
    }
  } catch {
    // Falls through to an ordinary link.
  }
  return { provider: 'link', id: '' };
}

// An X (Twitter) post: who posted it and its number. Null for any other address.
export function postRef(url: string): { user: string; id: string } | null {
  try {
    const u = new URL(url);
    if (!/^(mobile\.)?(x|twitter)\.com$/.test(hostOf(url))) return null;
    const path = u.pathname.match(/^\/(?:i\/web|([A-Za-z0-9_]{1,15}))\/status(?:es)?\/(\d{5,25})(?:\/|$)/);
    return path ? { user: path[1] || 'i', id: path[2] } : null;
  } catch {
    return null;
  }
}

// The key X's public embed service expects alongside a post's number.
export function postToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
}

// The asset number of a Getty Images picture page, or an empty string.
export function gettyId(url: string): string {
  try {
    const u = new URL(url);
    const host = hostOf(url);
    if (host === 'gty.im') return u.pathname.match(/^\/(\d{6,12})\/?$/)?.[1] || '';
    if (!/(^|\.)gettyimages\.[a-z.]{2,6}$/.test(host)) return '';
    return u.pathname.match(/^\/detail\/(?:.*\/)?(\d{6,12})\/?$/)?.[1] || '';
  } catch {
    return '';
  }
}

export const IMAGE_ORIGINS = ['commons', 'openverse', 'loc', 'web', 'source', 'contributed'];

// Merge the photographs the searches found into one list, taking from each search in turn so no
// one source crowds out the others. The same picture, or the same page, found twice is one photo.
export function mergeImages(groups: any[][], limit = 40): any[] {
  const out: any[] = [];
  const seen = new Set<string>();
  const longest = Math.max(0, ...groups.map((group) => list(group).length));
  for (let i = 0; i < longest && out.length < limit; i += 1) {
    for (const group of groups) {
      const raw = list(group)[i];
      const url = safeUrl(raw?.url);
      const file = safeUrl(raw?.file);
      const title = text(raw?.title, 200);
      if (!url || !file || !title || out.length >= limit) continue;
      if (seen.has(urlKey(url)) || seen.has(urlKey(file))) continue;
      seen.add(urlKey(url));
      seen.add(urlKey(file));
      out.push({
        url,
        file,
        thumb: safeUrl(raw.thumb) || file,
        title,
        credit: text(raw.credit, 120),
        date: text(raw.date, 40),
        description: text(raw.description, 300),
        license: text(raw.license, 40),
        origin: oneOf(raw.origin, IMAGE_ORIGINS, 'web'),
      });
    }
  }
  return out;
}

function idOr(value: unknown): string {
  return /^[A-Za-z0-9_-]{11}$/.test(String(value || '')) ? String(value) : '';
}

// ---- Standing ----------------------------------------------------------------------------

// Two documents from one publisher are one source. Archive items stand alone.
function publisher(doc: any): string {
  return doc.origin === 'web' ? hostOf(doc.url) : `${doc.origin}:${doc.id}`;
}

// How much a set of documents can carry:
//   2  at least two separate publishers, neither of them opinion, both reachable, and at least
//      one with its quoted wording confirmed on the page
//   1  at least one usable document
//   0  nothing usable
// A scan, photo or file somebody added (origin "contributed") can back a claim, but its origin is
// unchecked, so it never counts as one of the two independent publishers.
export function weight(ids: unknown, docs: any[]): number {
  const wanted = new Set(list(ids).map(String));
  const usable = docs.filter((d) => wanted.has(d.id) && d.status !== 'dead' && !WEAK_KINDS.includes(d.kind));
  if (!usable.length) return 0;
  const independent = usable.filter((d) => d.origin !== 'contributed');
  const confirmed = independent.some((d) => list(d.passages).some((p) => p.check === 'found'));
  return new Set(independent.map(publisher)).size >= 2 && confirmed ? 2 : 1;
}

// Where a claim stands, worked out from the documents for and against it. An inference (motive,
// intent, "who benefits") has no support until a document states it outright.
export function standing(claim: any, docs: any[]): { standing: string; note: string } {
  const support = claim?.inferred ? 0 : weight(claim?.supports, docs);
  const against = weight(claim?.disputes, docs);
  if (support === 2 && !against) return { standing: 'established', note: 'Two or more independent sources back it, with the wording confirmed on the page.' };
  if (support && against) return { standing: 'conflicted', note: 'Sources back it and sources dispute it.' };
  if (!support && against === 2) return { standing: 'rejected', note: 'No source backs it, and two or more independent sources contradict it.' };
  if (support) return { standing: 'lead', note: 'One source backs it. A second independent source would establish it.' };
  if (claim?.inferred) return { standing: 'lead', note: 'An inference: no document found states it outright.' };
  return { standing: 'lead', note: against ? 'No source backs it yet, and one disputes it.' : 'No source found yet, for or against.' };
}

// A connection or a route is either on the record or a lead to follow.
export function linkStanding(docIds: unknown, docs: any[]): string {
  return weight(docIds, docs) === 2 ? 'established' : 'lead';
}

export function countStandings(claims: any[]): Record<string, number> {
  const counts: Record<string, number> = { established: 0, conflicted: 0, rejected: 0, lead: 0 };
  for (const claim of list(claims)) if (counts[claim?.standing] !== undefined) counts[claim.standing] += 1;
  return counts;
}

// Run again whenever a source is added or removed: every standing follows from the sources.
export function restand(topic: any) {
  const docs = list(topic?.sources);
  const ids = new Set(docs.map((d) => d.id));
  const keep = (value: unknown) => list(value).map(String).filter((id) => ids.has(id));
  const claims = list(topic?.claims).map((c) => {
    const claim = { ...c, supports: keep(c.supports), disputes: keep(c.disputes) };
    return { ...claim, ...standing(claim, docs) };
  });
  const links = list(topic?.links).map((l) => ({ ...l, docs: keep(l.docs), standing: linkStanding(keep(l.docs), docs) }));
  const routes = list(topic?.routes).map((r) => ({ ...r, docs: keep(r.docs), standing: linkStanding(keep(r.docs), docs) }));
  const events = list(topic?.events).map((e) => ({ ...e, docs: keep(e.docs) }));
  return { claims, links, routes, events, counts: countStandings(claims) };
}

// ---- The finished topic ------------------------------------------------------------------

function coordinates(raw: any): { lat: number; lng: number } | null {
  if (raw?.lat === null || raw?.lng === null || raw?.lat === '' || raw?.lng === '') return null;
  const lat = Number(raw?.lat);
  const lng = Number(raw?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

export const CASE_KINDS = ['fact', 'reasoning', 'gap'];

// The strongest honest argument that a claim is true. It is an argument, not evidence: it never
// enters `standing`. A step may only be called a recorded fact if it cites a document we hold;
// otherwise it is shown as reasoning.
export function caseFor(raw: any, cited: (value: unknown) => string[]) {
  const points = list(raw?.points)
    .filter((p) => text(p?.text, 400))
    .slice(0, 6)
    .map((p) => {
      const docs = cited(p.docs);
      const kind = oneOf(p.kind, CASE_KINDS, 'reasoning');
      return { text: text(p.text, 400), kind: kind === 'fact' && !docs.length ? 'reasoning' : kind, docs };
    });
  const argument = text(raw?.argument, 700);
  return argument || points.length ? { argument, points } : null;
}

export function assemble(raw: any, docs: any[], videos: any[]) {
  const docIds = new Set(docs.map((d) => d.id));
  const cited = (value: unknown) => [...new Set(list(value).map(String))].filter((id) => docIds.has(id));

  const claims = list(raw?.claims)
    .filter((c) => text(c?.text, 400))
    .slice(0, 14)
    .map((c, i) => {
      const supports = cited(c.supports);
      const claim = {
        id: `c${i + 1}`,
        text: text(c.text, 400),
        role: oneOf(c.role, CLAIM_ROLES, 'record'),
        inferred: c.inferred === true,
        reason: text(c.reason, 500),
        supports,
        disputes: cited(c.disputes).filter((id) => !supports.includes(id)),
        would_settle: text(c.would_settle, 300),
        case_for: caseFor(c.case_for, cited),
      };
      return { ...claim, ...standing(claim, docs) };
    });

  // A comparison may only quote passages that were actually collected from that document.
  const side = (value: any) => {
    const doc = docs.find((d) => d.id === String(value?.doc));
    const quote = text(value?.quote, 500);
    const passage = doc && list(doc.passages).find((p) => quoteFound(quote, p.text));
    return passage ? { doc: doc.id, quote, check: passage.check } : null;
  };
  const comparisons = list(raw?.comparisons)
    .map((c) => ({
      title: text(c?.title, 160),
      a: side(c?.a),
      b: side(c?.b),
      conflict: text(c?.conflict, 500),
      ordinary_explanation: text(c?.ordinary_explanation, 500),
    }))
    .filter((c) => c.title && c.a && c.b && c.a.doc !== c.b.doc)
    .slice(0, 8)
    .map((c, i) => ({ id: `x${i + 1}`, ...c }));

  const names = new Map<string, string>();
  const entities = list(raw?.entities)
    .filter((e) => text(e?.name, 90))
    .slice(0, 24)
    .map((e, i) => {
      const id = `e${i + 1}`;
      names.set(normalize(e.name), id);
      return {
        id,
        label: text(e.name, 90),
        type: oneOf(e.type, ENTITY_TYPES, 'concept'),
        description: text(e.description, 400),
        // For a symbol: what the sources say it means, and who says so.
        meaning: text(e.meaning, 300),
      };
    });
  const entityId = (value: unknown) => names.get(normalize(value)) || '';

  const links = list(raw?.links)
    .map((l) => {
      const linkDocs = cited(l?.docs);
      return {
        source: entityId(l?.source),
        target: entityId(l?.target),
        relation: text(l?.relation, 80) || 'linked to',
        note: text(l?.note, 300),
        docs: linkDocs,
        standing: linkStanding(linkDocs, docs),
      };
    })
    .filter((l) => l.source && l.target && l.source !== l.target)
    .slice(0, 44);

  const claimIds = new Set(claims.map((c) => c.id));
  const claimRefs = (value: unknown) => list(value).map(String).filter((id) => claimIds.has(id));

  const events = list(raw?.events)
    .map((e) => ({
      date: text(e?.date, 40),
      title: text(e?.title, 140),
      description: text(e?.description, 400),
      docs: cited(e?.docs),
      claims: claimRefs(e?.claims),
      entities: [...new Set(list(e?.entities).map(entityId).filter(Boolean))],
    }))
    .filter((e) => e.title && dateKey(e.date))
    .sort((a, b) => dateKey(a.date) - dateKey(b.date))
    .slice(0, 30)
    .map((e, i) => ({ id: `t${i + 1}`, ...e }));

  const placeNames = new Map<string, string>();
  const places = list(raw?.places)
    .map((p) => ({ raw: p, at: coordinates(p) }))
    .filter((p) => p.at && text(p.raw?.name, 120))
    .slice(0, 20)
    .map((p, i) => {
      const id = `p${i + 1}`;
      placeNames.set(normalize(p.raw.name), id);
      return {
        id,
        name: text(p.raw.name, 120),
        ...(p.at as { lat: number; lng: number }),
        date: text(p.raw.date, 60),
        what_happened: text(p.raw.what_happened, 400),
        claims: claimRefs(p.raw.claims),
      };
    });
  const placeId = (value: unknown) => placeNames.get(normalize(value)) || '';
  const routes = list(raw?.routes)
    .map((r) => {
      const routeDocs = cited(r?.docs);
      return { from: placeId(r?.from), to: placeId(r?.to), label: text(r?.label, 160), docs: routeDocs, standing: linkStanding(routeDocs, docs) };
    })
    .filter((r) => r.from && r.to && r.from !== r.to)
    .slice(0, 20);

  const notes = new Map(list(raw?.footage).map((f) => [String(f?.id), f]));
  const footage = videos.map((v) => {
    const f: any = notes.get(v.id) || {};
    const by = text(f.verified_by, 200);
    let verification = oneOf(f.verification, FOOTAGE, 'unverified');
    // "Verified footage" has to name who verified it.
    if (verification === 'verified' && !by) verification = 'reported';
    return {
      ...v,
      relevant: f.relevant !== false,
      shows: text(f.shows, 400) || v.shows || '',
      verification,
      verified_by: verification === 'verified' ? by : '',
      place: placeId(f.place),
      graphic: Boolean(v.graphic || f.graphic),
    };
  }).filter((v) => v.relevant).map(({ relevant: _relevant, ...v }) => v);

  return {
    summary: text(raw?.summary, 1800),
    where_it_stands: text(raw?.where_it_stands, 600),
    origin: text(raw?.origin, 900),
    kernel: text(raw?.kernel, 700),
    other_side: text(raw?.other_side, 1200),
    open_questions: list(raw?.open_questions).map((q) => text(q, 300)).filter(Boolean).slice(0, 6),
    leads: list(raw?.leads).map((q) => text(q, 300)).filter(Boolean).slice(0, 6),
    sources: docs,
    claims,
    comparisons,
    entities,
    links,
    events,
    places,
    routes,
    videos: footage,
    counts: countStandings(claims),
  };
}

// ---- Contributions -----------------------------------------------------------------------

// What a new source bears on, as judged by the model, applied to the topic. Only claims that
// exist can be touched, and a source cannot both back and dispute the same claim.
export function attach(topic: any, sourceId: string, bearing: any) {
  const claims = list(topic?.claims).map((c) => ({ ...c, supports: [...list(c.supports)], disputes: [...list(c.disputes)] }));
  for (const link of list(bearing?.claims)) {
    const claim = claims.find((c) => c.id === String(link?.claim));
    if (!claim || claim.supports.includes(sourceId) || claim.disputes.includes(sourceId)) continue;
    if (link?.stance === 'supports') {
      claim.supports.push(sourceId);
      // A document that states the claim outright ends its time as a bare inference.
      if (link?.states_it === true) claim.inferred = false;
    } else if (link?.stance === 'disputes') {
      claim.disputes.push(sourceId);
    }
  }
  const lead = text(bearing?.new_lead, 400);
  if (lead && claims.length < LIMITS.claims && !claims.some((c) => normalize(c.text) === normalize(lead))) {
    const next = 1 + Math.max(0, ...claims.map((c) => Number(String(c.id).slice(1)) || 0));
    claims.push({
      id: `c${next}`, text: lead, role: 'theory', inferred: false, reason: 'Raised by a contributed source.',
      supports: [sourceId], disputes: [], would_settle: '',
    });
  }
  return claims;
}

export function nextId(prefix: string, items: any[]): string {
  return `${prefix}${1 + Math.max(0, ...list(items).map((item) => Number(String(item?.id || '').slice(prefix.length)) || 0))}`;
}

// ---- Digging deeper ----------------------------------------------------------------------

// How large a topic may grow.
export const LIMITS = { sources: 150, claims: 90, entities: 60, links: 120, events: 90, places: 40, comparisons: 24 };

// Adds what a further round of searching found to a topic that already exists. Nothing is
// renumbered or removed, so reports and video packs that cite the topic keep working. Each
// "finding" is what the model drew from one line of inquiry: it may tie the new sources to
// claims that exist ("bearing"), raise new claims, and add events, entities, links and places.
// As everywhere else, a claim's standing is worked out from its sources afterwards.
export function extend(topic: any, findings: any[], newDocs: any[]) {
  const sources = [...list(topic?.sources), ...newDocs];
  const docIds = new Set(sources.map((d) => d.id));
  const cited = (value: unknown) => [...new Set(list(value).map(String))].filter((id) => docIds.has(id));
  const claims = list(topic?.claims).map((c) => ({ ...c, supports: [...list(c.supports)], disputes: [...list(c.disputes)] }));
  const entities = [...list(topic?.entities)];
  const links = [...list(topic?.links)];
  const events = [...list(topic?.events)];
  const places = [...list(topic?.places)];
  const comparisons = [...list(topic?.comparisons)];
  const leads = [...list(topic?.leads)];
  const open = [...list(topic?.open_questions)];
  const sameText = (a: unknown, b: unknown) => normalize(a) === normalize(b);

  for (const found of list(findings)) {
    for (const b of list(found?.bearing)) {
      const claim = claims.find((c) => c.id === String(b?.claim));
      if (!claim) continue;
      for (const id of cited(b?.supports)) if (!claim.supports.includes(id) && !claim.disputes.includes(id)) claim.supports.push(id);
      for (const id of cited(b?.disputes)) if (!claim.supports.includes(id) && !claim.disputes.includes(id)) claim.disputes.push(id);
      if (b?.states_it === true && cited(b?.supports).length) claim.inferred = false;
    }

    // New claims are called n1, n2, ... inside one finding; they get their real numbers here.
    const local = new Map<string, string>();
    list(found?.claims).forEach((c, i) => {
      const words = text(c?.text, 400);
      if (!words) return;
      const known = claims.find((k) => sameText(k.text, words));
      if (known) {
        local.set(`n${i + 1}`, known.id);
        return;
      }
      if (claims.length >= LIMITS.claims) return;
      const supports = cited(c.supports);
      const id = nextId('c', claims);
      local.set(`n${i + 1}`, id);
      claims.push({
        id,
        text: words,
        role: oneOf(c.role, CLAIM_ROLES, 'record'),
        inferred: c.inferred === true,
        reason: text(c.reason, 500),
        supports,
        disputes: cited(c.disputes).filter((d) => !supports.includes(d)),
        would_settle: text(c.would_settle, 300),
      });
    });
    const claimRefs = (value: unknown) => [...new Set(list(value).map((v) => local.get(String(v)) || String(v)))].filter((id) => claims.some((c) => c.id === id));

    const entityId = (value: unknown) => entities.find((e) => sameText(e.label, value))?.id || '';
    for (const e of list(found?.entities)) {
      const label = text(e?.name, 90);
      if (!label || entityId(label) || entities.length >= LIMITS.entities) continue;
      entities.push({ id: nextId('e', entities), label, type: oneOf(e.type, ENTITY_TYPES, 'concept'), description: text(e.description, 400), meaning: text(e.meaning, 300) });
    }
    for (const l of list(found?.links)) {
      const source = entityId(l?.source);
      const target = entityId(l?.target);
      const relation = text(l?.relation, 80) || 'linked to';
      if (!source || !target || source === target || links.length >= LIMITS.links) continue;
      if (links.some((k) => k.source === source && k.target === target && sameText(k.relation, relation))) continue;
      links.push({ source, target, relation, note: text(l?.note, 300), docs: cited(l?.docs), standing: 'lead' });
    }
    for (const e of list(found?.events)) {
      const title = text(e?.title, 140);
      const date = text(e?.date, 40);
      if (!title || !dateKey(date) || events.length >= LIMITS.events) continue;
      if (events.some((k) => sameText(k.title, title) && dateKey(k.date) === dateKey(date))) continue;
      events.push({
        id: nextId('t', events), date, title, description: text(e?.description, 400), docs: cited(e?.docs), claims: claimRefs(e?.claims),
        entities: [...new Set(list(e?.entities).map(entityId).filter(Boolean))],
      });
    }
    for (const p of list(found?.places)) {
      const name = text(p?.name, 120);
      const at = coordinates(p);
      if (!name || !at || places.length >= LIMITS.places || places.some((k) => sameText(k.name, name))) continue;
      places.push({ id: nextId('p', places), name, ...at, date: text(p?.date, 60), what_happened: text(p?.what_happened, 400), claims: claimRefs(p?.claims) });
    }
    // A comparison may only quote passages that were actually collected from that document.
    const side = (value: any) => {
      const doc = sources.find((d) => d.id === String(value?.doc));
      const quote = text(value?.quote, 500);
      const passage = doc && list(doc.passages).find((p) => quoteFound(quote, p.text));
      return passage ? { doc: doc.id, quote, check: passage.check } : null;
    };
    for (const c of list(found?.comparisons)) {
      const title = text(c?.title, 160);
      const a = side(c?.a);
      const b = side(c?.b);
      if (!title || !a || !b || a.doc === b.doc || comparisons.length >= LIMITS.comparisons || comparisons.some((k) => sameText(k.title, title))) continue;
      comparisons.push({ id: nextId('x', comparisons), title, a, b, conflict: text(c?.conflict, 500), ordinary_explanation: text(c?.ordinary_explanation, 500) });
    }
    for (const lead of list(found?.leads).map((l) => text(l, 300)).filter(Boolean)) {
      if (leads.length < 14 && !leads.some((k) => sameText(k, lead))) leads.push(lead);
    }
    for (const question of list(found?.open_questions).map((q) => text(q, 300)).filter(Boolean)) {
      if (open.length < 14 && !open.some((k) => sameText(k, question))) open.push(question);
    }
  }

  events.sort((a, b) => dateKey(a.date) - dateKey(b.date));
  const next = { ...topic, sources, claims, links, events };
  return { sources, entities, places, comparisons, leads, open_questions: open, ...restand(next) };
}
