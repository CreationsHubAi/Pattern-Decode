import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  CLAIM_ROLES, DOC_KINDS, ENTITY_TYPES, LENS_TEXT, LIMITS, extend, hostOf, list, mergeDocuments, nextId, text, urlKey,
} from '../../shared/topic.ts';
import { RULES, ask, checkDocument, inBatches, signedIn } from '../../shared/fetch.ts';

// Digging deeper into a topic that already exists. One investigation covers a theory in a single
// pass; a large subject (a programme that ran for twenty years, with hundreds of sub-projects)
// has far more on the record than one pass can hold. Each round here:
//   plan     splits what has NOT been covered yet into up to eight separate lines of inquiry
//   gather   searches the web for each line (two calls of four searches, run side by side)
//   check    opens every new page and keeps only the quotations that are really on it
//   weigh    reads each line's sources: ties them to the existing claims, raises new claims,
//            and adds events, people, places and contradictions
//   sum      rewrites where the theory stands, now that there is more to go on
// Nothing is renumbered, so reports that cite the topic keep working. A round can be run again
// and again until the topic reaches its size limits (LIMITS in base44/shared/topic.ts).

const ANGLES = 8;
const PAGE = 20;
const LOCK_MINUTES = 12;

const ref = { type: 'array', items: { type: 'string' } };

const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    angles: {
      type: 'array',
      items: {
        type: 'object',
        properties: { title: { type: 'string' }, looks_for: { type: 'string' } },
        required: ['title', 'looks_for'],
      },
    },
  },
  required: ['angles'],
};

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
            items: { type: 'object', properties: { text: { type: 'string' }, locator: { type: 'string' } }, required: ['text'] },
          },
        },
        required: ['title', 'url', 'passages'],
      },
    },
  },
  required: ['documents'],
};

const FINDING_SCHEMA = {
  type: 'object',
  properties: {
    bearing: {
      type: 'array',
      items: {
        type: 'object',
        properties: { claim: { type: 'string' }, supports: ref, disputes: ref, states_it: { type: 'boolean' } },
        required: ['claim'],
      },
    },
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
        properties: { name: { type: 'string' }, type: { type: 'string', enum: ENTITY_TYPES }, description: { type: 'string' }, meaning: { type: 'string' } },
        required: ['name', 'type'],
      },
    },
    links: {
      type: 'array',
      items: {
        type: 'object',
        properties: { source: { type: 'string' }, target: { type: 'string' }, relation: { type: 'string' }, note: { type: 'string' }, docs: ref },
        required: ['source', 'target', 'relation'],
      },
    },
    events: {
      type: 'array',
      items: {
        type: 'object',
        properties: { date: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, docs: ref, claims: ref, entities: ref },
        required: ['date', 'title'],
      },
    },
    places: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, lat: { type: 'number' }, lng: { type: 'number' }, date: { type: 'string' }, what_happened: { type: 'string' }, claims: ref },
        required: ['name', 'lat', 'lng'],
      },
    },
    leads: ref,
    open_questions: ref,
  },
  required: ['claims'],
};

const SUM_SCHEMA = {
  type: 'object',
  properties: { where_it_stands: { type: 'string' }, summary: { type: 'string' }, other_side: { type: 'string' } },
  required: ['where_it_stands', 'summary'],
};

function planPrompt(topic: any) {
  return `A research tool is testing this conspiracy theory against documents: "${topic.title}"
THE QUESTION BEING TESTED: ${topic.question}
FIELD: ${LENS_TEXT[topic.lens] || LENS_TEXT.any}

It has already covered the ground below. Your job is to find what it has MISSED. A subject like this has many separate parts: individual operations and sub-projects, named people and what each did, victims and their cases, institutions and contractors, funding channels, places, specific documents and file series, inquiries and hearings, court cases and settlements, what was destroyed or withheld, what happened in other countries, later releases and admissions, the best-known disputed claims, and the strongest rebuttals.

Return "angles": exactly ${ANGLES} separate lines of inquiry that are NOT already covered, most important first. Each one must be narrow enough that a single web search can go deep on it, and different enough from the others that they will not return the same pages. For each:
- "title": 3 to 8 words naming it specifically (a named sub-project, person, case, hearing, document or place, not a general heading).
- "looks_for": one sentence saying exactly which records, facts and disputes to look for.
At least two of the ${ANGLES} must be the parts of the theory that are most disputed or least supported, so they get tested as hard as the rest.

CLAIMS ALREADY COVERED:
${JSON.stringify(list(topic.claims).map((c) => c.text))}

SOURCES ALREADY HELD:
${JSON.stringify(list(topic.sources).map((d) => `${d.title} (${hostOf(d.url) || d.origin})`))}

LINES ALREADY DUG IN EARLIER ROUNDS:
${JSON.stringify(list(topic.plan?.dug))}

${RULES}

Return only the JSON object.`;
}

function gatherPrompt(topic: any, angle: any) {
  return `You are gathering documents for an investigator. Use live web search, and go deep on ONE part of a larger subject.

THE THEORY BEING TESTED: "${topic.title}"
THE QUESTION: ${topic.question}
THE PART TO DIG INTO: ${angle.title}
WHAT TO LOOK FOR: ${angle.looks_for}

Find up to 10 documents about that part specifically. Run several different searches: by the names involved, by document and file numbers, by date, and on the sites where such records are kept (government reading rooms and declassified-file libraries, court and legislative records, national archives, university collections, newspapers of the time, books and academic studies). Prefer the original record over an article about it. Include the documents that back this part of the theory AND the documents that cut against it. Do not return general overviews of the whole subject.

For each:
- "title", "author" (person or body), "date" (as exact as the source gives), "url" (the page itself, not a search page or a home page).
- "kind": primary (an original record from the time), official (government or institution statement), court (ruling, filing, finding of a court or tribunal), academic, news, ngo (rights group, watchdog, UN body report), reference (encyclopedia, museum, library), commentary (opinion, blog), social (social media post).
- "passages": 2 to 4 short quotations (one to three sentences each) that state specific facts about this part: names, dates, amounts, numbers, findings. Copied EXACTLY from the page, with "locator" (page number, section or timestamp) when there is one.

${RULES}

Return only the JSON object.`;
}

function findingPrompt(topic: any, angle: any, docs: any[]) {
  const library = docs.map((d) => ({
    id: d.id,
    title: d.title,
    author: d.author,
    date: d.date,
    kind: d.kind,
    from: hostOf(d.url),
    page: d.status === 'ok' ? 'opened' : 'could not be opened',
    passages: d.passages.map((p: any) => `${p.text}${p.check === 'found' ? ' [wording confirmed]' : ''}`),
  }));
  return `You are the investigator. New documents have come in on one part of a conspiracy theory that is already being tested. Read them and record everything specific they add. Use ONLY these documents: no outside knowledge for facts, quotations or sources.

THE THEORY: "${topic.title}"
THE QUESTION BEING TESTED: ${topic.question}
THE PART THESE DOCUMENTS ARE ABOUT: ${angle.title} (${angle.looks_for})

CLAIMS ALREADY ON FILE (by id):
${JSON.stringify(list(topic.claims).map((c) => ({ id: c.id, text: c.text })))}

PEOPLE, INSTITUTIONS AND PLACES ALREADY ON FILE:
${JSON.stringify(list(topic.entities).map((e) => e.label))}

NEW DOCUMENTS:
${JSON.stringify(library)}

Return:
1. "bearing": for each claim already on file that these documents speak to: "claim" (its id), "supports" (ids of the new documents that state or directly back it), "disputes" (ids that cut against it), and "states_it": true if a document states the claim outright. Leave a claim out rather than stretch a document.
2. "claims": every NEW claim these documents make that is not already on file: aim for 5 to 12. Be specific: one fact per claim, with the name, date, place, amount or number the document gives. A named sub-project, a named person's role, a named victim's case, a specific finding of an inquiry, a specific sum paid, a specific file destroyed are each a claim of their own. Include what the theory's proponents assert about this part and what the record says in answer. For each: "text", "role" (theory: a claim the conspiracy theory makes; record: a claim of the established account or a fact both sides accept), "inferred" (true if no document here states it outright; motive, intent and cover-up are inferences unless a document states them), "reason" (one or two sentences on what the documents say), "supports" and "disputes" (document ids), and "would_settle" (the specific record that would settle it). Do not grade a claim: where it stands is worked out afterwards.
3. "comparisons": every place where two of these documents say different things about the same fact: "title", side "a" and "b" as { "doc": id, "quote": words copied exactly from one of that document's passages }, "conflict", and "ordinary_explanation" (the most mundane way both could be true or one mistaken).
4. "entities": the people, institutions, events, places, works, symbols and concepts these documents name that are not already on file, each with a one-sentence "description" of its documented role. "links": connections by name (new or already on file), with a short verb-phrase "relation" and the "docs" that record it.
5. "events": every dated event these documents record: "date" (YYYY-MM-DD, YYYY-MM or YYYY), "title" (under 12 words), "description", "docs", the "claims" it bears on (an id from the list on file, or "n1" for the first new claim you return, "n2" for the second), and "entities" (by name).
6. "places": real locations these documents name, with accurate "lat" and "lng", "date", "what_happened" and "claims".
7. "leads": up to 3 concrete next steps (a named file to request, an archive, a testimony). "open_questions": up to 3 things these documents leave unanswered, each naming the record that would answer it.

${RULES}

Return only the JSON object.`;
}

function sumPrompt(topic: any) {
  const claims = list(topic.claims).map((c) => ({ text: c.text, role: c.role, standing: c.standing, backing: list(c.supports).length, disputing: list(c.disputes).length, inferred: Boolean(c.inferred) }));
  return `A conspiracy theory has been tested against documents, and more has now been found. Rewrite where it stands, using ONLY the claims below and the standing each one has been given by rule from its sources (established: two independent sources back it; conflicted: sources on both sides; rejected: sources contradict it and none back it; lead: not yet settled).

THE THEORY: "${topic.title}"
THE QUESTION BEING TESTED: ${topic.question}

CLAIMS AND WHERE EACH STANDS:
${JSON.stringify(claims)}

Return:
- "where_it_stands": two or three sentences on which parts of the theory the documents bear out, which they contradict and which they leave open. Where things stand today, not a final verdict.
- "summary": 150 to 220 words of plain analytical prose covering the breadth of what is now on file.
- "other_side": the strongest case against the theory, 60 to 120 words, stated fairly.

${RULES}

Return only the JSON object.`;
}

const fail = (error: string, status: number) => Response.json({ error }, { status });
const DRAFTS = { draft_depth1: [], draft_depth2: [], draft_checked: [] };

const full = (topic: any) => list(topic.sources).length >= LIMITS.sources || list(topic.claims).length >= LIMITS.claims;

async function plan(base44: any, topic: any, user: any) {
  if (full(topic)) return fail('This topic has reached its size limit. Add single sources from the Contribute tab instead.', 409);
  const dig = topic.plan?.dig;
  const fresh = dig?.at && Date.now() - Date.parse(dig.at) < LOCK_MINUTES * 60_000;
  if (fresh && dig.by !== user.id) return fail('Someone else is digging into this topic right now. Try again in a few minutes.', 409);
  const planned = await ask(base44, planPrompt(topic), PLAN_SCHEMA, false);
  const angles = list(planned?.angles)
    .map((a) => ({ title: text(a?.title, 90), looks_for: text(a?.looks_for, 300) }))
    .filter((a) => a.title && a.looks_for)
    .slice(0, ANGLES);
  if (!angles.length) return fail('No further lines of inquiry could be found for this topic.', 502);
  await base44.asServiceRole.entities.Topic.update(topic.id, { plan: { ...(topic.plan || {}), dig: { by: user.id, at: new Date().toISOString(), angles } }, ...DRAFTS });
  return Response.json({ angles: angles.map((a) => a.title) });
}

// Four searches side by side per call, so one slow search cannot hold up the other half.
async function gather(base44: any, topic: any, part: number) {
  const angles = list(topic.plan.dig.angles);
  const mine = angles.map((angle, index) => ({ angle, index })).filter(({ index }) => (index < ANGLES / 2 ? 1 : 2) === part);
  const found = await Promise.allSettled(mine.map(({ angle }) => ask(base44, gatherPrompt(topic, angle), DOCS_SCHEMA, true)));
  const documents = found.flatMap((result, i) => (result.status === 'fulfilled' ? list(result.value?.documents) : []).slice(0, 10).map((doc) => ({ ...doc, angle: mine[i].index })));
  await base44.asServiceRole.entities.Topic.update(topic.id, { [`draft_depth${part}`]: documents });
  return Response.json({
    part,
    lines: mine.map(({ angle, index }) => ({ index, title: angle.title, found: documents.filter((d) => d.angle === index).length })),
  });
}

// The new pages, in a fixed order, without the ones the topic already holds.
function candidates(topic: any) {
  const held = new Set(list(topic.sources).map((d) => urlKey(String(d.url || ''))));
  const drafts = [...list(topic.draft_depth1), ...list(topic.draft_depth2)];
  const angleOf = new Map(drafts.map((d) => [urlKey(String(d?.url || '')), d.angle]));
  // One group per line of inquiry, so no line is crowded out by another.
  const groups = Array.from({ length: ANGLES }, (_, index) => drafts.filter((d) => d.angle === index));
  const room = Math.max(0, LIMITS.sources - list(topic.sources).length);
  return mergeDocuments(groups, 80)
    .filter((d) => !held.has(urlKey(d.url)))
    .slice(0, room)
    .map((d) => ({ ...d, angle: angleOf.get(urlKey(d.url)) ?? 0 }));
}

// Opens the new pages a batch at a time; the page calls this until it answers "done".
async function check(base44: any, topic: any, page: number) {
  const all = candidates(topic);
  const batch = all.slice(page * PAGE, (page + 1) * PAGE);
  await inBatches(batch, 10, checkDocument);
  const checked = [...(page === 0 ? [] : list(topic.draft_checked)), ...batch.filter((d) => d.status !== 'dead')];
  await base44.asServiceRole.entities.Topic.update(topic.id, { draft_checked: checked });
  return Response.json({
    done: (page + 1) * PAGE >= all.length,
    next: page + 1,
    total: all.length,
    kept: checked.length,
    confirmed: checked.reduce((sum, d) => sum + d.passages.filter((p: any) => p.check === 'found').length, 0),
  });
}

async function weigh(base44: any, topic: any) {
  const topics = base44.asServiceRole.entities.Topic;
  const angles = list(topic.plan.dig.angles);
  const numbered: any[] = [];
  for (const doc of list(topic.draft_checked)) numbered.push({ ...doc, id: nextId('d', [...list(topic.sources), ...numbered]) });
  const done = { plan: { ...topic.plan, dig: null, dug: [...list(topic.plan.dug), ...angles.map((a) => a.title)].slice(-60) }, ...DRAFTS };
  if (!numbered.length) {
    await topics.update(topic.id, done);
    return fail('This round did not turn up any new sources. Try again: each round looks along different lines.', 502);
  }
  const lines = angles.map((angle, index) => ({ angle, docs: numbered.filter((d) => d.angle === index) })).filter((line) => line.docs.length);
  const read = await Promise.allSettled(lines.map((line) => ask(base44, findingPrompt(topic, line.angle, line.docs), FINDING_SCHEMA, false)));
  const findings = read.filter((r) => r.status === 'fulfilled').map((r: any) => r.value);
  if (!findings.length) return fail('The new sources could not be read this time. Try again in a moment.', 502);

  const before = list(topic.claims).length;
  const newDocs = numbered.map(({ angle: _angle, ...doc }) => doc);
  const built = extend(topic, findings, newDocs);
  // The picture each new page carries joins the photographs.
  const images = [...list(topic.images)];
  for (const doc of newDocs) {
    if (doc.image && images.length < 80) images.push({ id: nextId('i', images), url: doc.url, file: doc.image, thumb: doc.image, title: doc.title, credit: doc.author || hostOf(doc.url), date: doc.date, description: '', license: '', origin: 'source', source: doc.id });
  }
  const saved = await topics.update(topic.id, { ...built, images, ...done, depth: (topic.depth || 1) + 1, revision: (topic.revision || 1) + 1 });
  return Response.json({ topic: saved, added: { sources: newDocs.length, claims: built.claims.length - before, events: built.events.length - list(topic.events).length } });
}

async function sum(base44: any, topic: any) {
  const written = await ask(base44, sumPrompt(topic), SUM_SCHEMA, false);
  const patch: any = {};
  if (text(written?.where_it_stands, 600)) patch.where_it_stands = text(written.where_it_stands, 600);
  if (text(written?.summary, 1800)) patch.summary = text(written.summary, 1800);
  if (text(written?.other_side, 1200)) patch.other_side = text(written.other_side, 1200);
  const saved = Object.keys(patch).length ? await base44.asServiceRole.entities.Topic.update(topic.id, patch) : topic;
  return Response.json({ topic: saved });
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await signedIn(base44);
    if (!user) return fail('Sign in to dig deeper into a topic.', 401);
    const body = await req.json().catch(() => ({}));
    const topic = await base44.asServiceRole.entities.Topic.get(String(body?.topic_id || '')).catch(() => null);
    if (!topic || topic.status !== 'ready') return fail('That topic does not exist.', 404);

    if (body?.step === 'plan') return await plan(base44, topic, user);
    if (body?.step === 'sum') return await sum(base44, topic);
    // The remaining steps belong to the round that the plan step opened.
    if (topic.plan?.dig?.by !== user.id) return fail('Start a new round of digging first.', 409);
    if (body?.step === 'gather' && (body?.part === 1 || body?.part === 2)) return await gather(base44, topic, body.part);
    if (body?.step === 'check') return await check(base44, topic, Math.max(0, Math.min(10, Number(body?.page) || 0)));
    if (body?.step === 'weigh') return await weigh(base44, topic);
    return fail('Unknown step.', 400);
  } catch (error: any) {
    return fail(error?.message || 'Digging deeper failed.', 500);
  }
}
