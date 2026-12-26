import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  CLAIM_ROLES, DOC_KINDS, ENTITY_TYPES, FOOTAGE, GRADES, LENSES, LENS_TEXT,
  assemble, excerpts, hostOf, htmlToText, mergeDocuments, normalize, quoteFound, safeUrl, text, videoRef,
} from '../../shared/investigation.ts';

// One conspiracy theory, tested in four steps:
//   1. plan      turn the theory as the researcher worded it into a neutral question and search terms
//   2. gather    three web searches (the case for, the case against, footage) plus scanned
//                originals from the Internet Archive and any text the researcher pasted in
//   3. check     open every page and confirm the quoted wording is really on it
//   4. weigh     split the theory into its claims, compare the documents, grade each claim
// The grading rules and the verdict on the theory live in base44/shared/investigation.ts.

const AGENT = { 'User-Agent': 'PatternDecoder/3.0 (document research tool)' };

const RULES = `HOUSE RULES (they apply to everything you return):
- Real, checkable sources only. Never invent a document, a quotation, a person, a date or a web address. If you cannot find something, leave it out.
- A quotation is the source's exact words, copied character for character. Never paraphrase inside a quotation.
- The job is to TEST the conspiracy theory, not to confirm it and not to debunk it. Some conspiracy theories turned out to be true and are now on the record; many are false; most are a mix. Look as hard for the evidence against it as for the evidence for it, and let the documents decide.
- An official account is a source like any other: it is weighed on the documents, not taken on trust. The same goes for the theory's proponents. Never mock the theory or the people who hold it.
- Wrongdoing belongs to the specific people, governments, companies, organisations and decisions that the record names. Never attribute it to an ethnic, religious or national group as a whole, and never treat membership of such a group as evidence of anything. If the researcher's wording does that, investigate where that claim comes from and what the record shows, and say so plainly.
- For a living or historical person: only what is on the record (their acts, statements, rulings against them). An allegation is reported as an allegation, with who makes it. Never state that someone committed a crime unless a court or official inquiry found it.
- Sober, plain language. No sensational wording.`;

const DOCS_SCHEMA = {
  type: 'object',
  properties: {
    documents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          author: { type: 'string' },
          date: { type: 'string' },
          kind: { type: 'string', enum: DOC_KINDS.slice(0, -1) },
          url: { type: 'string' },
          passages: {
            type: 'array',
            items: {
              type: 'object',
              properties: { text: { type: 'string' }, locator: { type: 'string' } },
              required: ['text'],
            },
          },
        },
        required: ['title', 'url', 'passages'],
      },
    },
  },
  required: ['documents'],
};

const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    question: { type: 'string' },
    key_terms: { type: 'array', items: { type: 'string' } },
    archive_queries: { type: 'array', items: { type: 'string' } },
    footage_terms: { type: 'string' },
    wants_footage: { type: 'boolean' },
  },
  required: ['question', 'key_terms'],
};

const FOOTAGE_SCHEMA = {
  type: 'object',
  properties: {
    videos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          title: { type: 'string' },
          publisher: { type: 'string' },
          date: { type: 'string' },
          shows: { type: 'string' },
          graphic: { type: 'boolean' },
        },
        required: ['url', 'title'],
      },
    },
  },
  required: ['videos'],
};

const ref = { type: 'array', items: { type: 'string' } };
const CASE_SCHEMA = {
  type: 'object',
  properties: {
    finding: { type: 'string' },
    summary: { type: 'string' },
    case_against: { type: 'string' },
    origin: { type: 'string' },
    kernel: { type: 'string' },
    open_questions: ref,
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          role: { type: 'string', enum: CLAIM_ROLES },
          grade: { type: 'string', enum: GRADES },
          reason: { type: 'string' },
          supports: ref,
          disputes: ref,
          would_settle: { type: 'string' },
        },
        required: ['text', 'role', 'grade', 'reason'],
      },
    },
    contradictions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          a: { type: 'object', properties: { doc: { type: 'string' }, quote: { type: 'string' } } },
          b: { type: 'object', properties: { doc: { type: 'string' }, quote: { type: 'string' } } },
          conflict: { type: 'string' },
          ordinary_explanation: { type: 'string' },
        },
        required: ['title', 'a', 'b', 'conflict'],
      },
    },
    entities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          type: { type: 'string', enum: ENTITY_TYPES },
          description: { type: 'string' },
        },
        required: ['name', 'type'],
      },
    },
    links: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          source: { type: 'string' },
          target: { type: 'string' },
          relation: { type: 'string' },
          note: { type: 'string' },
          grade: { type: 'string', enum: GRADES },
          docs: ref,
        },
        required: ['source', 'target', 'relation', 'grade'],
      },
    },
    places: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          lat: { type: 'number' },
          lng: { type: 'number' },
          date: { type: 'string' },
          what_happened: { type: 'string' },
          claims: ref,
        },
        required: ['name', 'lat', 'lng'],
      },
    },
    routes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          from: { type: 'string' },
          to: { type: 'string' },
          label: { type: 'string' },
          grade: { type: 'string', enum: GRADES },
          docs: ref,
        },
        required: ['from', 'to', 'label'],
      },
    },
    footage: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          relevant: { type: 'boolean' },
          shows: { type: 'string' },
          verification: { type: 'string', enum: FOOTAGE },
          verified_by: { type: 'string' },
          place: { type: 'string' },
          graphic: { type: 'boolean' },
        },
        required: ['id'],
      },
    },
  },
  required: ['finding', 'summary', 'case_against', 'claims'],
};

function planPrompt(query: string, lens: string) {
  return `A researcher typed this conspiracy theory, or a suspicion that amounts to one, into a tool that tests such theories against documents: "${query}"
Field: ${LENS_TEXT[lens]}.

Prepare the search. Return:
- "question": the neutral question a careful investigator would ask to find out whether the theory is true, in one sentence. Keep the subject; drop any conclusion the wording assumes, in either direction.
- "key_terms": 4 to 8 single words or short names that would appear in a document about this (names, places, materials, years). No generic words.
- "archive_queries": 1 to 3 short keyword searches (2 to 4 words each, no punctuation) for finding scanned books, guidebooks, reports or pamphlets about the subject in a library catalogue. Empty if old printed sources would not help.
- "footage_terms": 2 to 4 words for finding video of the subject.
- "wants_footage": true if video evidence matters here (events that were filmed: wars, protests, disasters, speeches, hearings).`;
}

function gatherPrompt(question: string, query: string, lens: string, side: 'for' | 'against') {
  const want = side === 'for'
    ? `the documents that the conspiracy theory rests on, and the ORIGINAL records closest to the events: documents from the time (reports, minutes, memos, contracts, letters, court filings, declassified files, inquiry transcripts, official statistics), and first-hand reporting. Prefer the original document over an article about it. Include the earliest dated statement of the theory you can find (who first made it, where and when) and the evidence its best-known proponents cite. If any part of the theory has since been admitted, declassified or established by an inquiry or court, find that record.`
    : `the established account and the strongest evidence AGAINST the conspiracy theory: what official bodies, courts, scientists, historians and investigators say; primary records that contradict the theory; independent checks of it (other countries, rival institutions, later re-investigations); fact-checks of it; and the ordinary explanations for whatever looks strange.`;
  return `You are gathering documents for an investigator. Use live web search.

THE THEORY, IN THE RESEARCHER'S WORDS: "${query}"
THE QUESTION BEING TESTED: ${question}
FIELD: ${LENS_TEXT[lens]}

Find ${want}

Return 6 to 10 documents. For each:
- "title", "author" (person or body), "date" (as exact as the source gives), "url" (the page itself, not a search page or a home page).
- "kind": primary (an original record from the time), official (government or institution statement), court (ruling, filing, finding of a court or tribunal), academic, news, ngo (rights group, watchdog, UN body report), reference (encyclopedia, museum, library), commentary (opinion, blog), social (social media post).
- "passages": 1 to 3 short quotations (one to three sentences each) that bear directly on the question, copied EXACTLY from the page, with "locator" (page number, section or timestamp) when there is one.

${RULES}

Return only the JSON object.`;
}

function footagePrompt(question: string, query: string) {
  return `Use live web search to find VIDEO that documents the subject of this conspiracy theory.

THE THEORY, IN THE RESEARCHER'S WORDS: "${query}"
THE QUESTION BEING TESTED: ${question}

Return up to 8 videos. Prefer footage whose origin is known: news agencies and broadcasters, UN bodies, courts and official hearings, human-rights organisations, open-source verification teams, and archives. Include footage that supports the theory and footage that cuts against it.
For each: "url" (the video's own page: a YouTube watch link, an archive.org item, a Wikimedia Commons file, or the publisher's page), "title", "publisher", "date", "shows" (one sentence: what is visible, where and when, according to the publisher), and "graphic": true if it shows death, injury or bodies.

${RULES}

Return only the JSON object.`;
}

function weighPrompt(question: string, query: string, lens: string, docs: any[], videos: any[]) {
  const library = docs.map((d) => ({
    id: d.id,
    title: d.title,
    author: d.author,
    date: d.date,
    kind: d.kind,
    from: d.origin === 'archive' ? 'scanned original, Internet Archive' : d.origin === 'upload' ? "researcher's own document (origin unchecked)" : hostOf(d.url),
    page: d.status === 'ok' ? 'opened' : 'could not be opened',
    passages: d.passages.map((p: any) => `${p.text}${p.check === 'found' ? ' [wording confirmed]' : ''}`),
  }));
  const reel = videos.map((v) => ({ id: v.id, title: v.title, publisher: v.publisher, date: v.date, shows: v.shows }));

  return `You are the investigator. Weigh the documents below and write up what they show about this conspiracy theory. Use ONLY these documents and videos: no outside knowledge for facts, quotations or sources.

THE THEORY, IN THE RESEARCHER'S WORDS: "${query}"
THE QUESTION BEING TESTED: ${question}
FIELD: ${LENS_TEXT[lens]}

DOCUMENTS:
${JSON.stringify(library)}

VIDEOS:
${JSON.stringify(reel)}

Return:
1. "claims": 6 to 12 separate claims. First break the theory into the 3 to 7 claims it actually makes, from the checkable facts it starts from to the hidden plan, motive or cover-up it ends with; then add the main claims of the established account. Split compound claims: one fact per claim. Include the claims the researcher's wording assumes, even if the documents do not bear them out. For each:
   - "role": theory (a claim the conspiracy theory makes) or record (a claim of the established account, or a background fact both sides accept).
   - "grade":
       verified     the documents establish it: at least two independent sources, at least one of them an original record, official finding, court ruling or direct documentation, and no serious source disputes it.
       debated      credible sources support it, but it is contested, rests on a single source, or the sources disagree.
       speculation  an inference, or a claim no document here supports. Motive, intent, cover-up and "who benefits" are speculation unless a document states them.
     When in doubt, choose the lower grade.
   - "reason": one or two sentences saying why it gets that grade.
   - "supports": ids of the documents that back it. "disputes": ids of the documents that cut against it.
   - "would_settle": the specific record that would move it up or down a grade.
2. "contradictions": every place where two of the documents say different things about the same fact. This is the heart of the case. For each: "title", side "a" and side "b" as { "doc": id, "quote": words copied exactly from one of that document's passages above }, "conflict" (what exactly differs), and "ordinary_explanation" (the most mundane way both could be true or one could be mistaken: different dates, a rebuilt structure, a loose summary, a translation, a typo). Always give the ordinary explanation; leave it empty only if there is none.
3. "finding": one or two sentences: which parts of the theory the documents bear out, which they contradict and which they leave open. "summary": 120 to 180 words of plain analytical prose. "case_against": the strongest case against the theory, 60 to 120 words, stated fairly. "open_questions": up to 5 things still unanswered, each naming the record that would answer it.
   "origin": 40 to 100 words on where the theory comes from, as far as these documents show: the earliest dated statement of it, who made it, and what set it off. If the documents do not show this, say so in one sentence.
   "kernel": 30 to 80 words on the documented facts the theory grew out of: real events, programmes, admissions or errors that are on the record here. Empty if the documents establish none.
4. "entities": 8 to 18 people, institutions, events, places, works, symbols or concepts in the case, each with a one-sentence "description" of its documented role.
   "links": connections between them, by entity name. "relation" is a short verb phrase ("commissioned", "published", "ruled against", "funded"). Each link gets a "grade" by the same scale and the "docs" that record it. A link that is only a resemblance, a coincidence of timing or a shared symbol is speculation.
5. "places": every real location in the case with accurate "lat" and "lng", "date", "what_happened" there, and the "claims" it bears on (by position: "c1" is the first claim, "c2" the second). Use a specific site where the documents name one, otherwise the city.
   "routes": geographic connections between two of those places (by name) that the documents record: something shipped, copied, funded, ordered or moved from one to the other, with a "label", a "grade" and "docs".
6. "footage": for each video id: "relevant" (false if it is not about this case), "shows", the "place" it was filmed (one of the place names above), "graphic", and "verification":
       verified    an identified organisation has confirmed where and when it was filmed; name it in "verified_by".
       reported    published by a news organisation or official body, without independent confirmation of the footage itself.
       unverified  origin unknown, or re-uploaded without a source.

${RULES}

Return only the JSON object.`;
}

async function get(url: string, ms: number, headers: Record<string, string> = {}) {
  return await fetch(url, { headers: { ...AGENT, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(ms) });
}

// Reads at most `limit` bytes of a response, so a huge scan cannot exhaust memory.
async function readText(response: Response, limit: number) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let out = '';
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    out += decoder.decode(value, { stream: true });
  }
  await reader.cancel().catch(() => {});
  return out;
}

async function inBatches<T, R>(items: T[], size: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    const settled = await Promise.allSettled(items.slice(i, i + size).map(work));
    for (const result of settled) if (result.status === 'fulfilled') out.push(result.value);
  }
  return out;
}

async function ask(base44: any, prompt: string, schema: any, web: boolean) {
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    add_context_from_internet: web,
    response_json_schema: schema,
  });
  return typeof result === 'string' ? JSON.parse(result) : result;
}

function words(value: unknown) {
  return text(value, 80).replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

// Scanned books, guidebooks and reports from the Internet Archive, quoted from the scan itself.
async function archiveDocuments(queries: string[], terms: string[]) {
  const found = await inBatches(queries.slice(0, 3), 3, async (query) => {
    const q = `(${words(query)}) AND mediatype:texts AND -access-restricted-item:true`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=date&fl[]=creator&rows=5&sort[]=downloads+desc&output=json`;
    const response = await get(url, 10000);
    if (!response.ok) return [];
    return (await response.json())?.response?.docs || [];
  });
  const items = new Map<string, any>();
  for (const item of found.flat()) {
    if (/^[A-Za-z0-9._-]{3,100}$/.test(String(item?.identifier || '')) && items.size < 8) items.set(item.identifier, item);
  }
  const docs = await inBatches([...items.values()], 4, async (item) => {
    const response = await get(`https://archive.org/download/${item.identifier}/${item.identifier}_djvu.txt`, 15000);
    if (!response.ok) return null;
    const body = htmlToText(await readText(response, 3_000_000));
    const passages = excerpts(body, terms, 4, 520, 2);
    if (!passages.length) return null;
    const year = Number(String(item.date || '').slice(0, 4));
    return {
      origin: 'archive',
      title: item.title,
      author: Array.isArray(item.creator) ? item.creator.join('; ') : item.creator,
      date: year ? String(year) : '',
      kind: year && year <= 1945 ? 'primary' : 'reference',
      url: `https://archive.org/details/${item.identifier}`,
      passages: passages.map((p) => ({ text: p, locator: 'scanned text', check: 'found' })),
    };
  });
  return docs.filter(Boolean);
}

// Opens each web page and keeps only the quotations that are really on it.
async function checkDocument(doc: any) {
  if (doc.origin !== 'web') return;
  try {
    const response = await get(doc.url, 9000, { Accept: 'text/html,application/xhtml+xml,text/plain' });
    if (response.status === 404 || response.status === 410) {
      doc.status = 'dead';
      return;
    }
    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (!response.ok || !/text\/(html|plain)|xhtml/.test(type)) {
      doc.status = response.ok ? 'ok' : 'blocked';
      return;
    }
    const page = htmlToText(await readText(response, 1_500_000));
    // A page that renders in the browser arrives almost empty: nothing to check against.
    if (normalize(page).length < 600) {
      doc.status = 'blocked';
      return;
    }
    doc.status = 'ok';
    doc.passages = doc.passages
      .map((p: any) => ({ ...p, check: quoteFound(p.text, page) ? 'found' : 'not_found' }))
      .filter((p: any) => p.check === 'found');
  } catch {
    doc.status = 'blocked';
  }
}

const GRAPHIC = /\b(killed|kills|dead|death|deaths|bodies|body|massacre|corpse|wounded|bloody|execution|airstrike|air strike|bombing|shot)\b/i;

async function checkVideo(raw: any) {
  const url = safeUrl(raw?.url);
  if (!url) return null;
  const { provider, id } = videoRef(url);
  const base = {
    url,
    provider,
    title: text(raw.title, 200),
    publisher: text(raw.publisher, 120),
    date: text(raw.date, 40),
    shows: text(raw.shows, 400),
    embed: '',
    file: '',
    thumb: '',
    license: '',
    graphic: Boolean(raw.graphic),
  };
  try {
    if (provider === 'youtube') {
      if (!id) return null;
      const response = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, 8000);
      if (!response.ok) return null;
      const meta = await response.json();
      return {
        ...base,
        url: `https://www.youtube.com/watch?v=${id}`,
        title: text(meta.title, 200) || base.title,
        publisher: text(meta.author_name, 120) || base.publisher,
        embed: `https://www.youtube-nocookie.com/embed/${id}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
    if (provider === 'archive') {
      if (!id) return null;
      const response = await get(`https://archive.org/metadata/${id}/metadata`, 8000);
      const meta = response.ok ? (await response.json())?.result : null;
      if (meta?.mediatype !== 'movies') return null;
      return {
        ...base,
        title: text(meta.title, 200) || base.title,
        publisher: text(Array.isArray(meta.creator) ? meta.creator[0] : meta.creator, 120) || base.publisher,
        date: text(meta.date, 40) || base.date,
        embed: `https://archive.org/embed/${id}`,
        thumb: `https://archive.org/services/img/${id}`,
      };
    }
    if (provider === 'commons') return id ? base : null;
    const response = await get(url, 8000, { Accept: 'text/html' });
    return response.status === 404 || response.status === 410 ? null : base;
  } catch {
    return provider === 'link' ? base : null;
  }
}

// Freely licensed video from Wikimedia Commons, playable in the page.
async function commonsVideos(terms: string) {
  const query = words(terms);
  if (!query) return [];
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=5&gsrsearch=${encodeURIComponent(`${query} filetype:video`)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&iiextmetadatafilter=DateTimeOriginal|Artist|ImageDescription|LicenseShortName`;
  const response = await get(url, 9000);
  if (!response.ok) return [];
  const pages = Object.values((await response.json())?.query?.pages || {}) as any[];
  return pages
    .map((page) => {
      const info = page?.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      const plain = (value: unknown) => text(htmlToText(String(value || '')), 300);
      if (!info?.url || !info?.descriptionurl) return null;
      return {
        url: info.descriptionurl,
        provider: 'commons',
        title: text(String(page.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '), 200),
        publisher: plain(meta.Artist?.value).slice(0, 120),
        date: plain(meta.DateTimeOriginal?.value).slice(0, 40),
        shows: plain(meta.ImageDescription?.value),
        embed: '',
        file: info.url,
        thumb: info.thumburl || '',
        license: plain(meta.LicenseShortName?.value).slice(0, 40),
        graphic: false,
      };
    })
    .filter(Boolean);
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const query = typeof body?.query === 'string' ? body.query.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
    const lens = LENSES.includes(body?.lens) ? body.lens : 'any';
    if (query.length < 3) {
      return Response.json({ error: 'Name the theory you want to test.' }, { status: 400 });
    }
    // Text the researcher pasted in: their own scans, transcripts or notes of a document.
    const pasted = (Array.isArray(body?.documents) ? body.documents : [])
      .slice(0, 3)
      .map((d: any) => ({ title: text(d?.title, 160), body: String(d?.text || '').slice(0, 40000) }))
      .filter((d: any) => d.title && d.body.trim().length > 40);

    const plan = await ask(base44, planPrompt(query, lens), PLAN_SCHEMA, false);
    const question = text(plan?.question, 300) || query;
    const terms = (Array.isArray(plan?.key_terms) ? plan.key_terms : []).map((t: unknown) => text(t, 40)).filter(Boolean).slice(0, 8);
    const archiveQueries = (Array.isArray(plan?.archive_queries) ? plan.archive_queries : []).map(words).filter(Boolean);
    const footageTerms = words(plan?.footage_terms) || terms.slice(0, 3).join(' ');
    const wantsFootage = plan?.wants_footage === true || lens === 'media';

    const [caseFor, caseAgainst, scans, webVideos, freeVideos] = await Promise.allSettled([
      ask(base44, gatherPrompt(question, query, lens, 'for'), DOCS_SCHEMA, true),
      ask(base44, gatherPrompt(question, query, lens, 'against'), DOCS_SCHEMA, true),
      archiveDocuments(archiveQueries, terms),
      wantsFootage ? ask(base44, footagePrompt(question, query), FOOTAGE_SCHEMA, true) : Promise.resolve({ videos: [] }),
      wantsFootage ? commonsVideos(footageTerms) : Promise.resolve([]),
    ]);
    const value = (result: PromiseSettledResult<any>, fallback: any) => (result.status === 'fulfilled' ? result.value : fallback);
    if (caseFor.status === 'rejected' && caseAgainst.status === 'rejected') throw caseFor.reason;

    const uploads = pasted.map((d: any) => ({
      origin: 'upload',
      title: d.title,
      url: '',
      passages: excerpts(d.body, terms, 5, 420, 1).map((p) => ({ text: p, check: 'found' })),
    })).filter((d: any) => d.passages.length);

    const documents = mergeDocuments([
      uploads,
      value(scans, []),
      value(caseFor, {})?.documents || [],
      value(caseAgainst, {})?.documents || [],
    ]);
    await inBatches(documents, 6, checkDocument);
    const live = documents.filter((d) => d.status !== 'dead').map((d, i) => ({ ...d, id: `d${i + 1}` }));
    if (live.length < 2) {
      return Response.json({ error: 'Too few documents could be found for that. Try naming the place, the people or the year.' }, { status: 502 });
    }

    const candidates = [...(value(webVideos, {})?.videos || []).slice(0, 8)];
    const checked = (await inBatches(candidates, 6, checkVideo)).filter(Boolean);
    const seen = new Set<string>();
    const videos = [...checked, ...value(freeVideos, [])]
      .filter((v: any) => (seen.has(v.url) ? false : seen.add(v.url)))
      .slice(0, 12)
      .map((v: any, i: number) => ({ ...v, id: `v${i + 1}`, graphic: v.graphic || GRAPHIC.test(`${v.title} ${v.shows}`) }));

    const weighed = await ask(base44, weighPrompt(question, query, lens, live, videos), CASE_SCHEMA, false);
    const investigation = assemble(weighed, live, videos);
    if (!investigation.claims.length) {
      return Response.json({ error: 'The documents found could not be weighed into a case. Try stating the theory more specifically.' }, { status: 502 });
    }

    return Response.json({ investigation: { ...investigation, question } });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'The investigation failed.' }, { status: 500 });
  }
}
