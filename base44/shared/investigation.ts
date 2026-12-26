// The rules of an investigation, kept free of network and SDK calls so they can be tested on
// their own (tests/investigation.test.js). Everything the model returns passes through here:
// what it says about a source is checked, and a grade it cannot back up is moved down.

export const LENSES = ['any', 'state', 'deaths', 'science', 'space', 'societies', 'history', 'media'];
export const GRADES = ['verified', 'debated', 'speculation'];
// A claim is either one the conspiracy theory makes or one from the established account.
export const CLAIM_ROLES = ['theory', 'record'];
export const VERDICTS = ['confirmed', 'partly', 'contested', 'unsupported', 'contradicted', 'unrated'];
export const DOC_KINDS = [
  'primary', 'official', 'court', 'academic', 'news', 'ngo', 'reference', 'commentary', 'social', 'upload',
];
export const ENTITY_TYPES = ['person', 'institution', 'event', 'place', 'work', 'symbol', 'concept'];
export const FOOTAGE = ['verified', 'reported', 'unverified'];

// Opinion and social posts can start a lead, but they never count towards a grade.
const WEAK_KINDS = ['commentary', 'social'];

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

function list(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function oneOf(value: unknown, allowed: string[], fallback: string): string {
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
export function mergeDocuments(groups: any[][], limit = 24): any[] {
  const byKey = new Map<string, any>();
  // Take from each search in turn, so the case against is never crowded out by the case for.
  const longest = Math.max(0, ...groups.map((group) => list(group).length));
  for (let i = 0; i < longest; i += 1) {
    for (const group of groups) {
      const raw = list(group)[i];
      if (!raw) continue;
      const origin = oneOf(raw.origin, ['web', 'archive', 'upload'], 'web');
      const url = safeUrl(raw.url);
      const title = text(raw.title, 200);
      if (!title || (!url && origin !== 'upload')) continue;
      const key = url ? url.replace(/^https?:\/\/(www\.)?/, '').replace(/[#?].*$/, (m) => (m[0] === '?' ? m.replace(/#.*/, '') : '')).replace(/\/$/, '') : `upload:${title}`;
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
        kind: origin === 'upload' ? 'upload' : oneOf(raw.kind, DOC_KINDS.slice(0, -1), 'reference'),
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

function idOr(value: unknown): string {
  return /^[A-Za-z0-9_-]{11}$/.test(String(value || '')) ? String(value) : '';
}

// ---- Grades ------------------------------------------------------------------------------

// Two documents from one publisher are one source. Archive items and uploads stand alone.
function publisher(doc: any): string {
  return doc.origin === 'web' ? hostOf(doc.url) : `${doc.origin}:${doc.id}`;
}

// The rule behind "Verified": at least two separate publishers, neither of them opinion, both
// reachable, and at least one with its quoted wording confirmed on the page.
export function enforceGrade(asked: unknown, supportIds: unknown, docs: any[]): { grade: string; note: string } {
  const wanted = oneOf(asked, GRADES, 'speculation');
  if (wanted === 'speculation') return { grade: 'speculation', note: '' };

  const ids = new Set(list(supportIds).map(String));
  const usable = docs.filter((d) => ids.has(d.id) && d.status !== 'dead' && !WEAK_KINDS.includes(d.kind));
  if (!usable.length) {
    return { grade: 'speculation', note: 'Moved down: no usable document supports it yet.' };
  }
  if (wanted === 'debated') return { grade: 'debated', note: '' };

  // A document the researcher pasted in can support a claim, but its origin is unchecked, so it
  // cannot be one of the two independent sources.
  const independent = usable.filter((d) => d.origin !== 'upload');
  if (new Set(independent.map(publisher)).size < 2) {
    return { grade: 'debated', note: 'Moved down from Verified: only one independent source supports it.' };
  }
  if (!independent.some((d) => list(d.passages).some((p) => p.check === 'found'))) {
    return { grade: 'debated', note: 'Moved down from Verified: no quoted passage could be confirmed on the source page.' };
  }
  return { grade: 'verified', note: '' };
}

// "Contradicted" is the mirror of "Verified": no usable document backs the claim, while the
// documents against it would be enough to verify a claim on their own.
export function isContradicted(grade: string, disputeIds: unknown, docs: any[]): boolean {
  return grade === 'speculation' && enforceGrade('verified', disputeIds, docs).grade === 'verified';
}

// The verdict on the theory as a whole, counted from the grades of the claims the theory itself
// makes. Claims from the established account do not move it. Like the grades, it is set by rule.
export function theoryVerdict(claims: any[]): string {
  const theory = list(claims).filter((c) => c?.role === 'theory');
  const total = theory.length;
  if (!total) return 'unrated';
  const verified = theory.filter((c) => c.grade === 'verified').length;
  const debated = theory.filter((c) => c.grade === 'debated').length;
  const contradicted = theory.filter((c) => c.contradicted === true).length;
  if (verified >= 2 && verified * 3 >= total * 2 && !contradicted) return 'confirmed';
  if (verified) return 'partly';
  if (contradicted * 2 >= total) return 'contradicted';
  if (debated) return 'contested';
  return 'unsupported';
}

// ---- The finished case -------------------------------------------------------------------

function coordinates(raw: any): { lat: number; lng: number } | null {
  if (raw?.lat === null || raw?.lng === null || raw?.lat === '' || raw?.lng === '') return null;
  const lat = Number(raw?.lat);
  const lng = Number(raw?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

export function assemble(raw: any, docs: any[], videos: any[]) {
  const docIds = new Set(docs.map((d) => d.id));
  const cited = (value: unknown) => [...new Set(list(value).map(String))].filter((id) => docIds.has(id));

  const claims = list(raw?.claims)
    .filter((c) => text(c?.text, 400))
    .slice(0, 14)
    .map((c, i) => {
      const supports = cited(c.supports);
      const { grade, note } = enforceGrade(c.grade, supports, docs);
      const disputes = cited(c.disputes).filter((id) => !supports.includes(id));
      return {
        id: `c${i + 1}`,
        text: text(c.text, 400),
        // Unless it is marked as the theory's own, a claim does not count towards the verdict.
        role: oneOf(c.role, CLAIM_ROLES, 'record'),
        grade,
        grade_note: note,
        contradicted: isContradicted(grade, disputes, docs),
        reason: text(c.reason, 500),
        supports,
        disputes,
        would_settle: text(c.would_settle, 300),
      };
    });

  // A comparison may only quote passages that were actually collected from that document.
  const side = (value: any) => {
    const doc = docs.find((d) => d.id === String(value?.doc));
    const quote = text(value?.quote, 500);
    const passage = doc && list(doc.passages).find((p) => quoteFound(quote, p.text));
    return passage ? { doc: doc.id, quote, check: passage.check } : null;
  };
  const contradictions = list(raw?.contradictions)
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
    .slice(0, 22)
    .map((e, i) => {
      const id = `e${i + 1}`;
      names.set(String(e.id ?? ''), id);
      names.set(normalize(e.name), id);
      return {
        id,
        label: text(e.name, 90),
        type: oneOf(e.type, ENTITY_TYPES, 'concept'),
        description: text(e.description, 400),
      };
    });
  const entityId = (value: unknown) => names.get(String(value ?? '')) || names.get(normalize(value)) || '';

  const links = list(raw?.links)
    .map((l) => {
      const linkDocs = cited(l?.docs);
      const { grade, note } = enforceGrade(l?.grade, linkDocs, docs);
      return {
        source: entityId(l?.source),
        target: entityId(l?.target),
        relation: text(l?.relation, 80) || 'linked to',
        note: text(l?.note, 300),
        grade,
        grade_note: note,
        docs: linkDocs,
      };
    })
    .filter((l) => l.source && l.target && l.source !== l.target)
    .slice(0, 40);

  const claimIds = new Set(claims.map((c) => c.id));
  const placeNames = new Map<string, string>();
  const places = list(raw?.places)
    .map((p) => ({ raw: p, at: coordinates(p) }))
    .filter((p) => p.at && text(p.raw?.name, 120))
    .slice(0, 20)
    .map((p, i) => {
      const id = `p${i + 1}`;
      placeNames.set(String(p.raw.id ?? ''), id);
      placeNames.set(normalize(p.raw.name), id);
      return {
        id,
        name: text(p.raw.name, 120),
        ...(p.at as { lat: number; lng: number }),
        date: text(p.raw.date, 60),
        what_happened: text(p.raw.what_happened, 400),
        claims: list(p.raw.claims).map(String).filter((id2) => claimIds.has(id2)),
      };
    });
  const placeId = (value: unknown) => placeNames.get(String(value ?? '')) || placeNames.get(normalize(value)) || '';
  const routes = list(raw?.routes)
    .map((r) => {
      const { grade } = enforceGrade(r?.grade, cited(r?.docs), docs);
      return { from: placeId(r?.from), to: placeId(r?.to), label: text(r?.label, 160), grade };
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
    verdict: theoryVerdict(claims),
    finding: text(raw?.finding, 500),
    summary: text(raw?.summary, 1800),
    origin: text(raw?.origin, 900),
    kernel: text(raw?.kernel, 700),
    case_against: text(raw?.case_against, 1200),
    open_questions: list(raw?.open_questions).map((q) => text(q, 300)).filter(Boolean).slice(0, 6),
    documents: docs,
    claims,
    contradictions,
    entities,
    links,
    places,
    routes,
    videos: footage,
  };
}
