import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  CASE_KINDS, CLAIM_ROLES, DOC_KINDS, ENTITY_TYPES, FOOTAGE, LENSES, LENS_TEXT,
  assemble, excerpts, hostOf, htmlToText, mergeDocuments, mergeImages, slugify, text,
} from '../../shared/topic.ts';
import {
  RULES, ask, checkDocument, checkImage, checkVideo, commonsImages, commonsVideos, get, inBatches, isGraphic, locImages, openverseImages,
  readText, rows, signedIn, words,
} from '../../shared/fetch.ts';

// One topic, built in steps the page calls one after another so the reader can watch it grow:
//   start    turn the theory into a neutral question and search terms; reuse the topic if it exists
//   gather   seven searches run side by side: the case for, the case against, what is being
//            posted about it (X, Reddit, forums), scanned originals from the Internet Archive,
//            footage, photographs from open archives (Wikimedia Commons, Openverse, the Library
//            of Congress), and photographs from anywhere on the web (X, picture agencies such as
//            Getty Images, the press, local collections)
//   check    open every page and keep only the quotations that are really on it
//   weigh    split the theory into its claims, compare the sources, set each claim's standing
// Each step saves to the Topic record, so the sources weighed are the ones the server checked.
// This first pass covers the theory as a whole. The deepen function then digs into its separate
// parts, and can be run again and again on the finished topic.
// The standing rules live in base44/shared/topic.ts.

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
    image_terms: { type: 'string' },
    image_queries: { type: 'array', items: { type: 'string' } },
    same_as: { type: 'string' },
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

const IMAGES_SCHEMA = {
  type: 'object',
  properties: {
    images: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          image_url: { type: 'string' },
          title: { type: 'string' },
          credit: { type: 'string' },
          date: { type: 'string' },
          shows: { type: 'string' },
        },
        required: ['url', 'title'],
      },
    },
  },
  required: ['images'],
};

const ref = { type: 'array', items: { type: 'string' } };
const CASE_SCHEMA = {
  type: 'object',
  properties: {
    where_it_stands: { type: 'string' },
    summary: { type: 'string' },
    other_side: { type: 'string' },
    origin: { type: 'string' },
    kernel: { type: 'string' },
    open_questions: ref,
    leads: ref,
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          role: { type: 'string', enum: CLAIM_ROLES },
          inferred: { type: 'boolean' },
          reason: { type: 'string' },
          supports: ref,
          disputes: ref,
          would_settle: { type: 'string' },
          case_for: {
            type: 'object',
            properties: {
              argument: { type: 'string' },
              points: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { text: { type: 'string' }, kind: { type: 'string', enum: CASE_KINDS }, docs: ref },
                  required: ['text', 'kind'],
                },
              },
            },
          },
        },
        required: ['text', 'role', 'inferred', 'reason'],
      },
    },
    comparisons: {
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
          meaning: { type: 'string' },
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
          docs: ref,
        },
        required: ['source', 'target', 'relation'],
      },
    },
    events: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          docs: ref,
          claims: ref,
          entities: ref,
        },
        required: ['date', 'title'],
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
  required: ['where_it_stands', 'summary', 'other_side', 'claims'],
};

function planPrompt(query: string, lens: string, existing: any[]) {
  return `A researcher typed this conspiracy theory, or a suspicion that amounts to one, into a tool that tests such theories against documents: "${query}"
Field: ${LENS_TEXT[lens]}.

Prepare the search. Return:
- "question": the neutral question a careful investigator would ask to find out whether the theory is true, in one sentence. Keep the subject; drop any conclusion the wording assumes, in either direction.
- "key_terms": 4 to 8 single words or short names that would appear in a document about this (names, places, materials, years). No generic words.
- "archive_queries": 1 to 3 short keyword searches (2 to 4 words each, no punctuation) for finding scanned books, guidebooks, reports or pamphlets about the subject in a library catalogue. Empty if old printed sources would not help.
- "footage_terms": 2 to 4 words for finding video of the subject.
- "wants_footage": true if video evidence matters here (events that were filmed: wars, protests, disasters, speeches, hearings).
- "image_terms": 2 to 4 words for finding photographs of the people, places, objects or documents involved.
- "image_queries": 2 to 4 picture searches, 3 to 6 plain words each, describing the specific photographs that would bear on the theory: the scenes its proponents point to as visual evidence, and the scenes the record would show if the ordinary explanation is right. Describe what is in the frame (for a theory about buried buildings: "building excavation mud lower floors", "street regrading raised sidewalk 1900"), not the theory's name.
- "same_as": if one of the topics below is about the SAME theory (the same subject and the same claim, however it is worded), its id; otherwise an empty string. A related but different theory is not the same.

EXISTING TOPICS:
${JSON.stringify(existing)}`;
}

function gatherPrompt(question: string, query: string, lens: string, side: 'for' | 'against' | 'social') {
  const want = side === 'social'
    ? `where the theory is argued in public: the most-shared and most-cited posts, threads and videos about it, by its proponents AND by the people answering them, on X (Twitter), Reddit, YouTube, Facebook, Telegram, TikTok, Substack, forums and personal blogs. Search those sites by name. Prefer posts that show something (a photograph, a scan, a map, a document) or make a specific, checkable statement over posts that only assert. Give each post's own address (for X, the link to the single post), the account or author, and the date. Their "kind" is social for a post or thread and commentary for a blog or newsletter.`
    : side === 'for'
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

// Photographs from anywhere on the web. Two searches: what people are sharing, and what picture
// agencies, the press and collections hold.
function imagesPrompt(question: string, query: string, scenes: string[], where: 'shared' | 'published') {
  const places = where === 'shared'
    ? `where people share them: posts on X (Twitter), Reddit threads, Facebook groups, Pinterest, Flickr, Instagram, forums and blogs. Search those sites by name. These are the pictures the theory's proponents point to and the pictures others post in answer.`
    : `where they are published and kept: picture agencies (Getty Images, Alamy, AP, Reuters, Shutterstock editorial, Bridgeman), newspapers and magazines, museums, city and university archives, historical societies and local-history sites. Search those sites by name. These are the pictures with a caption, a date and a photographer.`;
  return `Use live web search to find PHOTOGRAPHS that bear on this conspiracy theory.

THE THEORY, IN THE RESEARCHER'S WORDS: "${query}"
THE QUESTION BEING TESTED: ${question}
THE SCENES TO LOOK FOR: ${scenes.join('; ')}

Look ${places}

Return up to 10 photographs that actually show one of those scenes. A photograph of something else on the same subject is not wanted. For each:
- "url": the address of the page the photograph is on: the single post, the agency's page for that one picture, or the article. Not a search page, a board or a home page.
- "image_url": the direct address of the picture file, if the page gives one.
- "title": a plain caption, under 15 words, of what is in the frame.
- "credit": the photographer, agency, collection or account it comes from.
- "date": when it was taken, if the page says; otherwise empty.
- "shows": one sentence on what the page says the photograph shows, where and when. Report the page's own caption, and say whose caption it is. If the page gives no place or date, say that.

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
    from: d.origin === 'archive' ? 'scanned original, Internet Archive' : hostOf(d.url),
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
1. "claims": 10 to 14 separate claims. First break the theory into the 3 to 7 claims it actually makes, from the checkable facts it starts from to the hidden plan, motive or cover-up it ends with; then add the main claims of the established account. Split compound claims: one fact per claim. Include the claims the researcher's wording assumes, even if the documents do not bear them out. For each:
   - "role": theory (a claim the conspiracy theory makes) or record (a claim of the established account, or a background fact both sides accept).
   - "inferred": true if the claim is an inference that no document here states outright. Motive, intent, cover-up and "who benefits" are inferences unless a document states them. false if at least one document states it.
   - "reason": one or two sentences on what the documents say about it.
   - "supports": ids of the documents that state or directly back it. "disputes": ids of the documents that cut against it. Leave both empty rather than stretch a document.
   - "would_settle": the specific record that would settle it one way or the other.
   - "case_for" (theory claims only): the strongest honest case that this claim is true, argued the way a sharp researcher who believes it would argue it. "argument": 2 to 4 sentences of step-by-step reasoning from what is recorded to why the claim could be true. "points": 2 to 5 steps of that reasoning, each { "text", "kind", "docs" }. kind "fact" is something a document above states (give its ids in "docs"); kind "reasoning" is a logical step, a question of who benefits, a pattern or a precedent; kind "gap" is something the established account leaves unexplained, a record that should exist and is missing, or an inconsistency. Lean into the claim: do not hedge, rebut or water it down here, that is done elsewhere. But never invent a fact, a quote, a date or a document: anything not in the documents above must be kind "reasoning" or "gap".
   Do not give a claim a grade or a verdict: where each claim stands is worked out afterwards from the documents you list.
2. "comparisons": every place where two of the documents say different things about the same fact. This is the heart of the case. For each: "title", side "a" and side "b" as { "doc": id, "quote": words copied exactly from one of that document's passages above }, "conflict" (what exactly differs), and "ordinary_explanation" (the most mundane way both could be true or one could be mistaken: different dates, a rebuilt structure, a loose summary, a translation, a typo). Always give the ordinary explanation; leave it empty only if there is none.
3. "where_it_stands": two or three sentences on which parts of the theory the documents bear out, which they contradict and which they leave open. This is where things stand today, not a final verdict: write it so the reader wants to keep looking. "summary": 120 to 180 words of plain analytical prose. "other_side": the strongest case against the theory, 60 to 120 words, stated fairly. "open_questions": up to 5 things still unanswered, each naming the record that would answer it. "leads": up to 5 concrete next steps for someone researching this: an archive to request, a named file, a person's testimony, a document series to read.
   "origin": 40 to 100 words on where the theory comes from, as far as these documents show: the earliest dated statement of it, who made it, and what set it off. If the documents do not show this, say so in one sentence.
   "kernel": 30 to 80 words on the documented facts the theory grew out of: real events, programmes, admissions or errors that are on the record here. Empty if the documents establish none.
4. "entities": 8 to 18 people, institutions, events, places, works, symbols or concepts in the case, each with a one-sentence "description" of its documented role. For a symbol, emblem, number or name whose meaning matters to the theory, also give "meaning": what the documents say it means and who says so.
   "links": connections between them, by entity name. "relation" is a short verb phrase ("commissioned", "published", "ruled against", "funded"). Each link lists the "docs" that record it. A link that is only a resemblance, a coincidence of timing or a shared symbol has no docs.
   "events": 6 to 20 dated events for a timeline, in order: what happened, what was published, what was admitted or ruled. Each has "date" (YYYY-MM-DD, YYYY-MM or YYYY, as exact as the documents give), "title" (under 12 words), "description" (one or two sentences), the "docs" that record it, the "claims" it bears on (by position: "c1" is the first claim), and the "entities" involved (by name).
5. "places": every real location in the case with accurate "lat" and "lng", "date", "what_happened" there, and the "claims" it bears on (by position: "c1" is the first claim, "c2" the second). Use a specific site where the documents name one, otherwise the city.
   "routes": geographic connections between two of those places (by name) that the documents record: something shipped, copied, funded, ordered or moved from one to the other, with a "label" and "docs".
6. "footage": for each video id: "relevant" (false if it is not about this case), "shows", the "place" it was filmed (one of the place names above), "graphic", and "verification":
       verified    an identified organisation has confirmed where and when it was filmed; name it in "verified_by".
       reported    published by a news organisation or official body, without independent confirmation of the footage itself.
       unverified  origin unknown, or re-uploaded without a source.

${RULES}

Return only the JSON object.`;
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


const PARTS = ['for', 'against', 'social', 'archive', 'footage', 'images', 'webimages'];
const DRAFTS = { draft_for: [], draft_against: [], draft_social: [], draft_archive: [], draft_videos: [], draft_images: [], draft_web_images: [] };

const FROM: Record<string, string> = { archive: 'Internet Archive', commons: 'Wikimedia Commons', openverse: 'Openverse', loc: 'Library of Congress' };

const fail = (error: string, status: number) => Response.json({ error }, { status });

// What the page shows while a search is still running: titles and where they come from.
function preview(items: any[]) {
  return items.slice(0, 12).map((item) => ({
    title: text(item?.title, 120),
    from: FROM[item?.origin] || hostOf(String(item?.url || '')),
    thumb: text(item?.thumb, 700),
  })).filter((item) => item.title);
}

async function start(base44: any, user: any, body: any) {
  const query = typeof body?.query === 'string' ? body.query.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
  const lens = LENSES.includes(body?.lens) ? body.lens : 'any';
  if (query.length < 3) return fail('Name the theory you want to look into.', 400);

  const topics = base44.asServiceRole.entities.Topic;
  const known = rows(await topics.filter({ status: 'ready' }, '-updated_date', 150));
  const plan = await ask(base44, planPrompt(query, lens, known.map((t: any) => ({ id: t.id, title: t.title, question: t.question }))), PLAN_SCHEMA, false);
  const same = known.find((t: any) => t.id === String(plan?.same_as || ''));
  if (same) return Response.json({ existing: true, topic: { id: same.id, slug: same.slug, title: same.title } });

  const question = text(plan?.question, 300) || query;
  const terms = (Array.isArray(plan?.key_terms) ? plan.key_terms : []).map((t: unknown) => text(t, 40)).filter(Boolean).slice(0, 8);
  const topic = await topics.create({
    slug: `${slugify(query)}-${crypto.randomUUID().slice(0, 5)}`,
    title: query,
    question,
    lens,
    status: 'building',
    started_by_id: user.id,
    started_by_name: text(user.full_name || 'A researcher', 80),
    plan: {
      terms,
      archive_queries: (Array.isArray(plan?.archive_queries) ? plan.archive_queries : []).map(words).filter(Boolean).slice(0, 3),
      footage_terms: words(plan?.footage_terms) || terms.slice(0, 3).join(' '),
      image_terms: words(plan?.image_terms) || terms.slice(0, 3).join(' '),
      image_queries: (Array.isArray(plan?.image_queries) ? plan.image_queries : []).map(words).filter(Boolean).slice(0, 4),
      wants_footage: plan?.wants_footage === true || lens === 'media',
    },
    ...DRAFTS,
    revision: 0,
  });
  return Response.json({ existing: false, topic: { id: topic.id, slug: topic.slug, title: query, question, terms } });
}

async function gather(base44: any, topic: any, part: string) {
  const topics = base44.asServiceRole.entities.Topic;
  const { title: query, question, lens, plan } = topic;
  if (part === 'for' || part === 'against' || part === 'social') {
    const found = await ask(base44, gatherPrompt(question, query, lens, part), DOCS_SCHEMA, true);
    const documents = (Array.isArray(found?.documents) ? found.documents : []).slice(0, 10);
    await topics.update(topic.id, { [`draft_${part}`]: documents });
    return Response.json({ part, found: preview(documents) });
  }
  if (part === 'archive') {
    const scans = await archiveDocuments(plan?.archive_queries || [], plan?.terms || []);
    await topics.update(topic.id, { draft_archive: scans });
    return Response.json({ part, found: preview(scans) });
  }
  if (part === 'footage') {
    const [web, free] = await Promise.allSettled([
      plan?.wants_footage ? ask(base44, footagePrompt(question, query), FOOTAGE_SCHEMA, true) : Promise.resolve({ videos: [] }),
      commonsVideos(plan?.footage_terms || ''),
    ]);
    const candidates = web.status === 'fulfilled' && Array.isArray(web.value?.videos) ? web.value.videos.slice(0, 8) : [];
    const checked = (await inBatches(candidates, 6, checkVideo)).filter(Boolean);
    const seen = new Set<string>();
    const videos = [...checked, ...(free.status === 'fulfilled' ? free.value : [])]
      .filter((v: any) => (seen.has(v.url) ? false : seen.add(v.url)))
      .slice(0, 12);
    await topics.update(topic.id, { draft_videos: videos });
    return Response.json({ part, found: preview(videos) });
  }
  const subject = plan?.image_terms || '';
  const scenes: string[] = [...new Set([...(plan?.image_queries || []), subject].filter(Boolean))].slice(0, 4);
  if (part === 'webimages') {
    const asked = await Promise.allSettled((['shared', 'published'] as const).map((where) => ask(base44, imagesPrompt(question, query, scenes, where), IMAGES_SCHEMA, true)));
    const candidates = asked.map((a) => (a.status === 'fulfilled' && Array.isArray(a.value?.images) ? a.value.images.slice(0, 10) : []));
    // Every picture is traced to its page; then one list, taking from each search in turn.
    const checked = await Promise.all(candidates.map((found) => inBatches(found, 10, checkImage)));
    const images = mergeImages(checked.map((found) => found.filter(Boolean)), 20);
    await topics.update(topic.id, { draft_web_images: images });
    return Response.json({ part, found: preview(images) });
  }
  // Open archives: the subject itself, then each scene the theory turns on.
  const lookups = [subject, ...scenes.filter((scene) => scene !== subject)].filter(Boolean).slice(0, 4);
  const found = await Promise.allSettled([
    ...lookups.map((terms, i) => commonsImages(terms, i ? 6 : 12)),
    ...lookups.map((terms) => openverseImages(terms)),
    ...lookups.map((terms) => locImages(terms)),
  ]);
  const images = mergeImages(found.map((f) => (f.status === 'fulfilled' ? f.value : [])), 30);
  await topics.update(topic.id, { draft_images: images });
  return Response.json({ part, found: preview(images) });
}

// Opens every page found and keeps only the quotations that are really on it.
async function check(base44: any, topic: any) {
  const documents = mergeDocuments([topic.draft_archive || [], topic.draft_for || [], topic.draft_against || [], topic.draft_social || []]);
  await inBatches(documents, 8, checkDocument);
  const sources = documents.filter((d) => d.status !== 'dead').map((d, i) => ({ ...d, id: `d${i + 1}` }));
  if (sources.length < 2) {
    await base44.asServiceRole.entities.Topic.update(topic.id, { status: 'failed' });
    return fail('Too few sources could be found for that. Try naming the place, the people or the year.', 502);
  }
  const videos = (topic.draft_videos || []).map((v: any, i: number) => ({ ...v, id: `v${i + 1}`, graphic: v.graphic || isGraphic(`${v.title} ${v.shows}`) }));
  // Photographs: those found across the web and in the open archives, turn about, then the
  // picture each source page carries.
  const images = [
    ...mergeImages([topic.draft_web_images || [], topic.draft_images || []], 40),
    ...sources.filter((d) => d.image).map((d) => ({ url: d.url, file: d.image, thumb: d.image, title: d.title, credit: d.author || hostOf(d.url), date: d.date, description: '', license: '', origin: 'source', source: d.id })),
  ].slice(0, 50).map((image: any, i: number) => ({ ...image, id: `i${i + 1}` }));
  await base44.asServiceRole.entities.Topic.update(topic.id, { sources, videos, images, ...DRAFTS });
  return Response.json({
    sources: sources.map((d) => ({ id: d.id, title: d.title, from: d.origin === 'archive' ? 'Internet Archive' : hostOf(d.url), status: d.status, confirmed: d.passages.filter((p: any) => p.check === 'found').length })),
    dropped: documents.length - sources.length,
    videos: videos.length,
    images: images.length,
  });
}

async function weigh(base44: any, topic: any) {
  const topics = base44.asServiceRole.entities.Topic;
  const sources = topic.sources || [];
  const videos = topic.videos || [];
  if (sources.length < 2) return fail('The sources have not been checked yet.', 409);
  const weighed = await ask(base44, weighPrompt(topic.question, topic.title, topic.lens, sources, videos), CASE_SCHEMA, false);
  const built = assemble(weighed, sources, videos);
  if (!built.claims.length) {
    await topics.update(topic.id, { status: 'failed' });
    return fail('The sources found could not be weighed into claims. Try stating the theory more specifically.', 502);
  }
  const saved = await topics.update(topic.id, { ...built, status: 'ready', revision: 1, contributions: [] });
  return Response.json({ topic: saved });
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await signedIn(base44);
    if (!user) return fail('Sign in to start an investigation.', 401);
    const body = await req.json().catch(() => ({}));
    if (body?.step === 'start') return await start(base44, user, body);

    const topic = await base44.asServiceRole.entities.Topic.get(String(body?.topic_id || '')).catch(() => null);
    if (!topic) return fail('That topic does not exist.', 404);
    // A topic is built once, by the person who started it. After that it changes only through
    // contributions.
    if (topic.status !== 'building' || topic.started_by_id !== user.id) return fail('This topic is not being built by you.', 409);

    if (body?.step === 'gather' && PARTS.includes(body?.part)) return await gather(base44, topic, body.part);
    if (body?.step === 'check') return await check(base44, topic);
    if (body?.step === 'weigh') return await weigh(base44, topic);
    return fail('Unknown step.', 400);
  } catch (error: any) {
    return fail(error?.message || 'The investigation failed.', 500);
  }
}
