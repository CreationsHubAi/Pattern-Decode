import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  DOC_KINDS, ENTITY_TYPES, attach, excerpts, hostOf, htmlToText, list, nextId, normalize, oneOf, quoteFound, restand, safeUrl, text, urlKey, videoRef,
} from '../../shared/topic.ts';
import { RULES, ask, checkDocument, checkVideo, get, isGraphic, signedIn } from '../../shared/fetch.ts';

// Anyone signed in can add to a topic. Nothing is reviewed by a person: each addition is checked
// here, and what passes goes straight in.
//   link        a page, article, record or video on the web. The page must open, and any words
//               quoted from it must really be on it.
//   file        an uploaded scan, photo or PDF of something not online: a letter, a report, a
//               photograph. It must be a readable image or PDF. Its origin cannot be checked, so
//               it can back a claim but never counts as one of the two independent sources.
//   connection  a link between two items on the map, citing a source already in the topic.
//   remove      take back something you added.
// After every change each claim's standing is worked out again from all the sources.

const fail = (error: string, status: number) => Response.json({ error }, { status });

const BEARING_SCHEMA = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: DOC_KINDS.slice(0, -1) },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          claim: { type: 'string' },
          stance: { type: 'string', enum: ['supports', 'disputes'] },
          states_it: { type: 'boolean' },
        },
        required: ['claim', 'stance'],
      },
    },
    new_lead: { type: 'string' },
  },
  required: ['claims'],
};

function bearingPrompt(topic: any, source: any) {
  return `A researcher has added a new source to a shared research topic. Decide what it bears on. Use ONLY the source's own words below: no outside knowledge.

THE THEORY: "${topic.title}"
THE QUESTION BEING TESTED: ${topic.question}

THE CLAIMS SO FAR:
${JSON.stringify(list(topic.claims).map((c) => ({ id: c.id, text: c.text })))}

THE NEW SOURCE:
${JSON.stringify({ title: source.title, author: source.author, date: source.date, from: source.url ? hostOf(source.url) : 'an uploaded file', passages: source.passages.map((p: any) => p.text) })}

Return:
- "kind": primary (an original record from the time), official, court, academic, news, ngo, reference, commentary (opinion, blog), social (social media post).
- "claims": for each claim this source bears on directly, { "claim": its id, "stance": supports or disputes, "states_it": true only if the source states the claim outright rather than merely being consistent with it }. Leave a claim out rather than stretch the source. Most sources bear on one to three claims; an empty list is a fine answer.
- "new_lead": if the source raises a specific, checkable claim about this theory that is not in the list, state it in one neutral sentence. Otherwise an empty string.

${RULES}

Return only the JSON object.`;
}

async function addLink(base44: any, topic: any, body: any, by: any) {
  const url = safeUrl(body?.url);
  if (!url) return fail('That is not a web address that can be opened.', 422);
  const sources = list(topic.sources);
  if (sources.some((d) => d.url && urlKey(d.url) === urlKey(url))) return fail('That page is already one of this topic\'s sources.', 409);
  if (sources.length >= 80) return fail('This topic has reached its limit of 80 sources.', 409);

  // A video goes to the footage list; everything else is a document.
  const ref = videoRef(url);
  if (ref.provider !== 'link') {
    const video = await checkVideo({ url, title: body?.title, shows: body?.note });
    if (video?.embed || video?.file || ref.provider === 'commons') {
      if (list(topic.videos).some((v) => v.url === video.url)) return fail('That video is already in this topic.', 409);
      const id = nextId('v', topic.videos);
      const videos = [...list(topic.videos), {
        ...video, id, graphic: video.graphic || isGraphic(`${video.title} ${video.shows}`), verification: 'unverified', verified_by: '', place: '', contributed_by: by.name,
      }];
      return { patch: { videos }, kind: 'video', ref: id, title: video.title };
    }
    if (ref.provider !== 'archive') return fail('That video could not be opened.', 422);
  }

  const quote = text(body?.quote, 600);
  const doc: any = {
    id: nextId('d', sources),
    title: text(body?.title, 200),
    author: text(body?.author, 160),
    date: text(body?.date, 40),
    kind: 'reference',
    origin: 'web',
    url,
    status: 'unchecked',
    passages: quote ? [{ text: quote, locator: text(body?.locator, 80), check: 'unchecked' }] : [],
    contributed_by: by.name,
  };
  const page = await readable(url);
  await checkDocument(doc);
  if (doc.status === 'dead') return fail('That page could not be found (it returned "not found").', 422);
  if (quote && doc.status === 'ok' && !doc.passages.length) {
    return fail('The words you quoted were not found on that page. Copy them exactly as they appear there.', 422);
  }
  if (!doc.passages.length && page) {
    doc.passages = excerpts(page, list(topic.plan?.terms), 3, 420, 2).map((p) => ({ text: p, locator: '', check: 'found' }));
  }
  if (!doc.title) doc.title = hostOf(url);
  if (!doc.passages.length) {
    return fail(doc.status === 'ok'
      ? 'Nothing on that page mentions this topic. Quote the passage you mean, exactly as it appears.'
      : 'That page could not be read automatically. Quote the passage you mean so it can be recorded.', 422);
  }
  const bearing = await ask(base44, bearingPrompt(topic, doc), BEARING_SCHEMA, false).catch(() => ({ claims: [] }));
  doc.kind = oneOf(bearing?.kind, DOC_KINDS.slice(0, -1), 'reference');
  const next = { ...topic, sources: [...sources, doc] };
  next.claims = attach(next, doc.id, bearing);
  const images = doc.image && list(topic.images).length < 60
    ? [...list(topic.images), { id: nextId('i', topic.images), url, file: doc.image, thumb: doc.image, title: doc.title, credit: doc.author || hostOf(url), date: doc.date, description: '', license: '', origin: 'source', source: doc.id }]
    : list(topic.images);
  return { patch: { sources: next.sources, images, ...restand(next) }, kind: 'link', ref: doc.id, title: doc.title };
}

// The page as plain text, for finding passages when the contributor quoted none.
async function readable(url: string): Promise<string> {
  try {
    const response = await get(url, 9000, { Accept: 'text/html,text/plain' });
    if (!response.ok || !/text\/(html|plain)|xhtml/.test((response.headers.get('content-type') || '').toLowerCase())) return '';
    return htmlToText((await response.text()).slice(0, 1_500_000));
  } catch {
    return '';
  }
}

async function addFile(base44: any, topic: any, body: any, by: any) {
  const file = safeUrl(body?.file_url);
  const title = text(body?.title, 200);
  const says = String(body?.text || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
  if (!file) return fail('Upload the scan, photo or PDF first.', 422);
  if (!title) return fail('Give the document a title: what it is, who wrote it and when.', 422);
  if (says.length < 40) return fail('Type out what the document says, or describe what the photo shows, in at least a sentence or two.', 422);
  const sources = list(topic.sources);
  if (sources.length >= 80) return fail('This topic has reached its limit of 80 sources.', 409);
  if (sources.some((d) => d.file === file)) return fail('That file is already one of this topic\'s sources.', 409);

  // The file has to be there, and be something a reader can open: an image or a PDF.
  let type = '';
  try {
    const response = await get(file, 12000);
    type = (response.headers.get('content-type') || '').toLowerCase();
    await response.body?.cancel().catch(() => {});
    if (!response.ok) return fail('The uploaded file could not be opened.', 422);
  } catch {
    return fail('The uploaded file could not be opened.', 422);
  }
  const isImage = /^image\/(jpeg|png|gif|webp)/.test(type);
  if (!isImage && !/^application\/pdf/.test(type)) return fail('Only images (JPEG, PNG, GIF, WebP) and PDFs can be added.', 422);

  const doc: any = {
    id: nextId('d', sources),
    title,
    author: text(body?.author, 160),
    date: text(body?.date, 40),
    kind: 'upload',
    origin: 'contributed',
    url: '',
    file,
    file_type: isImage ? 'image' : 'pdf',
    status: 'ok',
    // The contributor's own transcription: readers can compare it with the file itself.
    passages: [{ text: says.slice(0, 600), locator: 'as transcribed by the contributor', check: 'unchecked' }],
    provenance: text(body?.provenance, 300),
    contributed_by: by.name,
  };
  const bearing = await ask(base44, bearingPrompt(topic, { ...doc, passages: [{ text: says }] }), BEARING_SCHEMA, false).catch(() => ({ claims: [] }));
  const next = { ...topic, sources: [...sources, doc] };
  next.claims = attach(next, doc.id, bearing);
  const images = isImage && list(topic.images).length < 60
    ? [...list(topic.images), { id: nextId('i', topic.images), url: file, file, thumb: file, title, credit: by.name, date: doc.date, description: says.slice(0, 300), license: '', origin: 'contributed', source: doc.id }]
    : list(topic.images);
  return { patch: { sources: next.sources, images, ...restand(next) }, kind: 'file', ref: doc.id, title };
}

// A new line on the map. Both ends are named; an end that is not on the map yet is added to it.
function addConnection(topic: any, body: any) {
  const docId = String(body?.source_id || '');
  if (!list(topic.sources).some((d) => d.id === docId)) return fail('Pick the source that records this connection.', 422);
  const entities = [...list(topic.entities)];
  const end = (value: any) => {
    const name = text(value?.name, 90);
    const known = entities.find((e) => e.id === String(value?.id || '')) || entities.find((e) => normalize(e.label) === normalize(name));
    if (known) return known.id;
    if (!name || entities.length >= 60) return '';
    const id = nextId('e', entities);
    entities.push({ id, label: name, type: oneOf(value?.type, ENTITY_TYPES, 'concept'), description: text(value?.description, 400), meaning: '' });
    return id;
  };
  const source = end(body?.from);
  const target = end(body?.to);
  const relation = text(body?.relation, 80);
  if (!source || !target || source === target) return fail('Name the two things this connects.', 422);
  if (!relation) return fail('Say how they are connected, in a few words: "funded", "wrote to", "was a member of".', 422);
  if (list(topic.links).length >= 120) return fail('This map has reached its limit of connections.', 409);
  const ref = `${source}>${target}>${normalize(relation)}`;
  if (list(topic.links).some((l) => `${l.source}>${l.target}>${normalize(l.relation)}` === ref)) return fail('That connection is already on the map.', 409);
  const next = { ...topic, entities, links: [...list(topic.links), { source, target, relation, note: text(body?.note, 300), docs: [docId], standing: 'lead' }] };
  return { patch: { entities, ...restand(next) }, kind: 'connection', ref, title: `${entities.find((e) => e.id === source).label} ${relation} ${entities.find((e) => e.id === target).label}` };
}

function remove(topic: any, body: any, user: any) {
  const entry = list(topic.contributions).find((c) => c.id === String(body?.contribution_id || ''));
  if (!entry) return fail('That contribution does not exist.', 404);
  if (entry.by_id !== user.id && user.role !== 'admin') return fail('You can only take back what you added yourself.', 403);
  const next = { ...topic };
  const patch: any = {};
  if (entry.kind === 'video') patch.videos = list(topic.videos).filter((v) => v.id !== entry.ref);
  if (entry.kind === 'link' || entry.kind === 'file') {
    next.sources = list(topic.sources).filter((d) => d.id !== entry.ref);
    patch.sources = next.sources;
    patch.images = list(topic.images).filter((i) => i.source !== entry.ref);
    patch.comparisons = list(topic.comparisons).filter((c) => c.a?.doc !== entry.ref && c.b?.doc !== entry.ref);
  }
  if (entry.kind === 'connection') {
    next.links = list(topic.links).filter((l) => `${l.source}>${l.target}>${normalize(l.relation)}` !== entry.ref);
  }
  return { patch: { ...patch, ...restand(next) }, removed: entry.id };
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await signedIn(base44);
    if (!user) return fail('Sign in to add to a topic.', 401);
    const body = await req.json().catch(() => ({}));
    const topics = base44.asServiceRole.entities.Topic;
    const topic = await topics.get(String(body?.topic_id || '')).catch(() => null);
    if (!topic || topic.status !== 'ready') return fail('That topic does not exist.', 404);

    const by = { id: user.id, name: text(user.full_name || 'A researcher', 80) };
    let result: any;
    if (body?.kind === 'link') result = await addLink(base44, topic, body, by);
    else if (body?.kind === 'file') result = await addFile(base44, topic, body, by);
    else if (body?.kind === 'connection') result = addConnection(topic, body);
    else if (body?.kind === 'remove') result = remove(topic, body, user);
    else return fail('Unknown kind of contribution.', 400);
    if (result instanceof Response) return result;

    const before = Object.fromEntries(list(topic.claims).map((c) => [c.id, c.standing]));
    const contributions = result.removed
      ? list(topic.contributions).filter((c) => c.id !== result.removed)
      : [...list(topic.contributions), {
        id: crypto.randomUUID().slice(0, 8), by_id: by.id, by_name: by.name, date: new Date().toISOString(),
        kind: result.kind, ref: result.ref, title: result.title, note: text(body?.note, 300),
      }];
    const saved = await topics.update(topic.id, { ...result.patch, contributions, revision: (topic.revision || 1) + 1 });
    // What moved, so the page can say "this changed where two claims stand".
    const moved = list(saved.claims)
      .filter((c) => before[c.id] !== c.standing)
      .map((c) => ({ id: c.id, text: c.text, from: before[c.id] || 'new', to: c.standing }));
    return Response.json({ topic: saved, moved, added: result.removed ? null : { kind: result.kind, ref: result.ref, title: result.title } });
  } catch (error: any) {
    return fail(error?.message || 'That could not be added.', 500);
  }
}
