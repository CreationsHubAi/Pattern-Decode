import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { hostOf, list, text } from '../../shared/topic.ts';
import { RULES, ask, signedIn } from '../../shared/fetch.ts';

// A starting kit for someone making a video about a topic: a script outline and a shot list,
// built only from the topic's own claims, sources, photographs and footage. It is written once
// per revision of the topic and shared by everyone.

const fail = (error: string, status: number) => Response.json({ error }, { status });
const ref = { type: 'array', items: { type: 'string' } };
const SCHEMA = {
  type: 'object',
  properties: {
    working_title: { type: 'string' },
    hook: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: { title: { type: 'string' }, narration: { type: 'string' }, claims: ref, sources: ref },
        required: ['title', 'narration'],
      },
    },
    shots: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          visual: { type: 'string' },
          media: { type: 'string' },
          on_screen_text: { type: 'string' },
          narration: { type: 'string' },
          source: { type: 'string' },
        },
        required: ['visual', 'narration'],
      },
    },
  },
  required: ['working_title', 'hook', 'sections', 'shots'],
};

function prompt(topic: any) {
  const claims = list(topic.claims).map((c) => ({ id: c.id, text: c.text, standing: c.standing, note: c.note, supports: c.supports, disputes: c.disputes }));
  const sources = list(topic.sources).map((d) => ({ id: d.id, title: d.title, author: d.author, date: d.date, from: d.url ? hostOf(d.url) : 'contributed file', quotes: list(d.passages).slice(0, 2).map((p) => p.text) }));
  const media = [
    ...list(topic.images).map((i) => ({ id: i.id, type: 'photo', title: i.title, date: i.date })),
    ...list(topic.videos).map((v) => ({ id: v.id, type: 'footage', title: v.title, date: v.date, shows: v.shows })),
  ];
  return `Plan a 6 to 10 minute documentary-style video about this research topic for an independent video maker. Use ONLY the material below: no outside facts, quotations or sources.

THE THEORY: "${topic.title}"
THE QUESTION: ${topic.question}
WHERE IT STANDS: ${topic.where_it_stands}
THE OTHER SIDE: ${topic.other_side}
OPEN QUESTIONS: ${JSON.stringify(topic.open_questions || [])}

CLAIMS (standing is set by rule from the sources: established, conflicted, rejected, lead):
${JSON.stringify(claims)}

SOURCES:
${JSON.stringify(sources)}

PHOTOS AND FOOTAGE:
${JSON.stringify(media)}

Return:
- "working_title": honest and specific, no clickbait.
- "hook": the first 15 seconds of narration: the question, and why it is still open.
- "sections": 4 to 7 sections in order. Each has a "title", "narration" (60 to 120 words, written to be spoken), the "claims" it covers (ids) and the "sources" it relies on (ids). Say where each claim stands in plain words: what is on the record, what is disputed, what is still only a lead. Include the other side. End on the open questions, not a conclusion.
- "shots": 12 to 24 shots in order. Each has "visual" (what is on screen), "media" (the id of a photo or footage item above if one fits, otherwise empty), "on_screen_text" (a short caption or an exact quote from a source, or empty), "narration" (the line spoken over it) and "source" (the source id it rests on, or empty).

${RULES}

Return only the JSON object.`;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await signedIn(base44);
    if (!user) return fail('Sign in to build a video pack.', 401);
    const body = await req.json().catch(() => ({}));
    const topics = base44.asServiceRole.entities.Topic;
    const topic = await topics.get(String(body?.topic_id || '')).catch(() => null);
    if (!topic || topic.status !== 'ready') return fail('That topic does not exist.', 404);
    if (topic.video_pack?.revision === topic.revision) return Response.json({ video_pack: topic.video_pack });

    const raw = await ask(base44, prompt(topic), SCHEMA, false);
    const claimIds = new Set(list(topic.claims).map((c) => c.id));
    const sourceIds = new Set(list(topic.sources).map((d) => d.id));
    const mediaIds = new Set([...list(topic.images), ...list(topic.videos)].map((m) => m.id));
    const video_pack = {
      revision: topic.revision,
      working_title: text(raw?.working_title, 160),
      hook: text(raw?.hook, 600),
      sections: list(raw?.sections).slice(0, 8).map((s) => ({
        title: text(s?.title, 120),
        narration: text(s?.narration, 1200),
        claims: list(s?.claims).map(String).filter((id) => claimIds.has(id)),
        sources: list(s?.sources).map(String).filter((id) => sourceIds.has(id)),
      })).filter((s) => s.title && s.narration),
      shots: list(raw?.shots).slice(0, 28).map((s) => ({
        visual: text(s?.visual, 300),
        media: mediaIds.has(String(s?.media)) ? String(s.media) : '',
        on_screen_text: text(s?.on_screen_text, 300),
        narration: text(s?.narration, 500),
        source: sourceIds.has(String(s?.source)) ? String(s.source) : '',
      })).filter((s) => s.visual),
    };
    if (!video_pack.sections.length) return fail('A video pack could not be written for this topic.', 502);
    await topics.update(topic.id, { video_pack });
    return Response.json({ video_pack });
  } catch (error: any) {
    return fail(error?.message || 'The video pack could not be built.', 500);
  }
}
