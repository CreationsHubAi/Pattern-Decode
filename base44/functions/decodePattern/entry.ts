import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const DOMAINS = ['any', 'actors', 'film', 'music', 'news', 'politics', 'books', 'social'];
const NODE_TYPES = ['person', 'work', 'branding', 'symbol', 'institution', 'concept', 'event'];
const LEVELS = ['no_resemblance', 'generic_motif', 'visual_echo', 'notable_overlap'];
const MEDIA = ['image', 'video', 'audio', 'text', 'other'];
const TRAILS = ['genealogy', 'resemblance', 'context'];

const FIELD: Record<string, string> = {
  any: 'any medium where the pattern is actually observable',
  actors: 'the public personae, casting, styling, imagery and public statements of actors and celebrities',
  film: 'film and television, including scenes, scripts, production design and marketing',
  music: 'music, lyrics, music videos, album art and performance imagery',
  news: 'news reporting, headlines and mainstream media framing',
  politics: 'politics, policy language, campaign imagery and state rhetoric',
  books: 'books, essays and literature',
  social: 'social media platforms, trends and online culture',
};

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    thesis: { type: 'string' },
    summary: { type: 'string' },
    confidence: { type: 'string', enum: ['speculative', 'moderate', 'strong'] },
    verdict: {
      type: 'object',
      properties: {
        level: { type: 'string', enum: LEVELS },
        statement: { type: 'string' },
        what_would_change_it: { type: 'string' },
      },
      required: ['level', 'statement'],
    },
    nodes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          type: { type: 'string', enum: NODE_TYPES },
          media: { type: 'string', enum: MEDIA },
          image_url: { type: 'string' },
          artifact: { type: 'string' },
          visual_features: { type: 'string' },
          lineage: { type: 'string' },
          evidence: { type: 'string' },
          source: { type: 'string' },
          source_url: { type: 'string' },
          significance: { type: 'string' },
        },
        required: ['id', 'label', 'type'],
      },
    },
    edges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          source: { type: 'string' },
          target: { type: 'string' },
          relation: { type: 'string' },
          trail: { type: 'string', enum: TRAILS },
          confidence: { type: 'number' },
          note: { type: 'string' },
          shared_features: { type: 'string' },
          differing_features: { type: 'string' },
          citation: { type: 'string' },
          citation_url: { type: 'string' },
        },
        required: ['source', 'target', 'relation'],
      },
    },
    sources: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          url: { type: 'string' },
        },
      },
    },
  },
  required: ['thesis', 'nodes', 'edges', 'verdict'],
};

function buildPrompt(query: string, domain: string) {
  return `You are a symbolic-pattern analyst. A researcher wants a CONNECTION MAP that compares two kinds of evidence and then reaches a stated conclusion.

PATTERN TO DECODE: "${query}"
FIELD OF EVIDENCE: ${FIELD[domain] || FIELD.any}

The map puts two classes of nodes side by side:

A. DOCUMENTED SYMBOLS — the specific iconography, motifs and coded imagery that is publicly documented as associated with this pattern: named symbols, their geometry, and where they were catalogued (law-enforcement bulletins, advocacy archives, court records, museum or academic iconography references, published glossaries). Name each one precisely, e.g. "boylover triangle", "the spiral", "the double heart", rather than "pedophile symbolism". The corpus is small: usually a handful of named marks, each issued by an identifiable body with a date. Give each its own node and describe its geometry as the catalogue draws it — enclosing shape, internal shapes, proportions, lettering inside — instead of gesturing at "symbolism".

B. BRANDING ARTEFACTS — the concrete, checkable pieces of the named subject's own identity, each as its own node of type "branding": the logo and wordmark geometry, the mascot or character, the colour palette, the typography, packaging and product shapes, thumbnail or poster composition, recurring slogans, gestures, props and set design. These must be real and specific, with a date range, not impressions.

Then connect them only where they actually share observable features, and connect them to the surrounding figures, works, institutions, events and concepts that carry the pattern.

RULES:
1. Use live web search. Every node must be a real, checkable thing. Never invent a title, quote, symbol, document or person, and never fabricate a URL. If you cannot source something, leave it out.
2. For every "symbol" and "branding" node, fill "artifact" with what the object literally is (and its date range where known), "visual_features" with its observable properties — shapes, angles, symmetry, containment, colour, typography, gaze, repetition, scale — and "source" plus "source_url" with where it is documented. For a documented symbol, "visual_features" must describe the mark itself — its enclosing shape, its internal shapes, proportions, any embedded figure — so a reader could draw it from the sentence alone; never substitute a description of how the symbol is used for a description of the symbol. For branding, "visual_features" must be describable by someone looking at the asset with no prompt from you.
3. Every comparison edge between a branding artefact and a documented symbol must carry BOTH "shared_features" and "differing_features". State the difference even when it is decisive (different arrangement, different direction, different enclosing shape, different context, a shape used by hundreds of unrelated brands). A comparison that lists no differences is not an analysis.
4. Resemblance is not association. A logo that echoes an old motif is not evidence of affiliation, endorsement, intent or conduct. Never state or imply that a real named person is a member of, controlled by, or secretly serving any agenda, and never allege that a real person committed a crime. For a "person" node the evidence is limited to public work and public statements. Say plainly when the honest answer is that only generic shapes are shared.
5. Calibrate confidence from observable overlap alone: 0.85-1.0 the same motif used the same way in a documented context; 0.5-0.8 the same geometry or arrangement with no shared context; 0.2-0.5 a loose aesthetic or archetypal echo; below 0.2 only where genuinely suggestive. Most logo-to-symbol comparisons belong below 0.5, and say so.
6. "verdict" is the conclusion the map supports. Level is one of ${LEVELS.join(' | ')} — choose the honest one, including "no_resemblance" or "generic_motif" when that is what the evidence shows. "statement" is 2-4 sentences: what this map does show, what it does not, and how the branding relates to the documented symbols. "what_would_change_it" names the evidence that would move the reading past resemblance — documented use, provenance, dated context, statements, or an established chain of influence.
7. Produce 18 to 24 nodes: at least 4 documented symbols and at least 8 branding artefacts, plus figures, works, institutions, concepts and events. Hunt the branding systematically rather than settling for the logo: logo mark, wordmark, mascot or character, colour palette, typography, product and packaging shape, thumbnail template, merchandise, set or studio design, recurring gesture or slogan. Leave out only categories that genuinely do not exist — never invent one to fill a slot. Produce 22 to 32 edges and make sure every node appears in at least one. Node ids are short unique lowercase slugs (letters, digits, hyphens).
8. "thesis" is one sentence naming the shape of the pattern. "summary" is 90-140 words of sober analytical prose, no first person, no sensationalism. Keep the distinction between "the pattern is visible in the iconography" and "the subject intends the pattern" explicit.

9. Every node carries "media": the medium the evidence for it is actually seen, watched, heard or read in — "image" (a logo, photograph, poster, thumbnail, printed mark, screenshot), "video" (a clip, video, film sequence, broadcast, livestream), "audio" (a song, recording, podcast, speech), "text" (an article, statement, document, catalogue entry, tweet) or "other". Pick the medium a reader would actually encounter it in, not the medium of the subject: a printed symbol is an image, a mascot is an image, a song is audio, a news report about it is text. Keep the map spread across at least three media where the evidence allows, since readers filter the map by medium.

10. Every node whose artefact can be looked at carries "image_url": a direct link to an IMAGE FILE that renders inline on its own (…jpg/.jpeg/.png/.svg/.webp, or a known image host) — never a page, a search result, a redirect or a data URI. Prefer Wikimedia Commons originals, official brand and press asset files, catalogue and bulletin scans, and, for video evidence, that video's own thumbnail (https://img.youtube.com/vi/<VIDEO_ID>/hqdefault.jpg, where VIDEO_ID comes from a URL you actually found). For a Wikimedia file use the original file URL as it appears (https://upload.wikimedia.org/wikipedia/commons/<a>/<ab>/<Name>.svg) rather than a /thumb/ address you have not seen, since guessed thumbnail sizes 404. Use only a URL that appeared in your search results; if you have none, leave it empty rather than construct or guess one. A link to a web page instead of an image file is discarded, so check that the address itself ends in an image extension or is a known image host. Nearly every logo, mascot, symbol, poster, packaging and video node should carry one, and the same file may serve several nodes only if it genuinely shows them.

11. Every edge carries "trail", and the two trails must stand apart. "genealogy" is a documented, dated chain of origin or influence — a mark issued by one body and adopted, renamed or reversed by another, a design derived from a documented earlier source. "resemblance" is a visual comparison of observable features between a branding artefact and a documented symbol. "context" is where something appears — a figure in a work, an institution publishing a catalogue, an event where a mark was displayed — with no claim about influence. Never label an edge "genealogy" on the strength of visual similarity: without a source recording the descent it is "resemblance" or "context".

12. Every "genealogy" edge carries "citation" (author, title, year — e.g. "FBI Symbolology Bulletin, 2007") and "citation_url" to the document that records the chain, and its "relation" names the direction of descent (e.g. "adopted from", "reversed version of", "derived from"). Produce at least four genealogy edges, so the lineage trail holds up on its own apart from the visual comparisons. A genealogy edge without a citation is not genealogy.

13. For every "symbol" and "branding" node fill "lineage" with the documented origin of the mark where one exists: the earlier body that issued or used it, the date, and what changed. Leave it empty when no documented origin was found rather than guessing one.

Node types: ${NODE_TYPES.join(' | ')}.
Return only the JSON object.`;
}

function slug(value: unknown, index: number) {
  const cleaned = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `node-${index}`;
}

function text(value: unknown, limit: number) {
  return String(value ?? '').slice(0, limit);
}

function inferMedia(node: any) {
  const url = String(node?.source_url || '').toLowerCase();
  if (/youtube|youtu\.be|vimeo|tiktok|dailymotion/.test(url)) return 'video';
  if (/spotify|soundcloud|bandcamp|podcast/.test(url)) return 'audio';
  if (/instagram|pinterest|flickr|imgur|\.(jpg|jpeg|png|gif|webp|svg)/.test(url)) return 'image';
  if (node?.visual_features) return 'image';
  if (url) return 'text';
  return 'other';
}

function inferTrail(edge: any) {
  if (edge?.shared_features || edge?.differing_features) return 'resemblance';
  if (edge?.citation) return 'genealogy';
  return 'context';
}

function sanitize(raw: any) {
  const list = Array.isArray(raw?.nodes) ? raw.nodes.slice(0, 26) : [];
  const idMap = new Map<string, string>();
  const used = new Set<string>();
  const nodes = list.map((n: any, i: number) => {
    let id = slug(n?.id || n?.label, i);
    while (used.has(id)) id = `${id}-${i}`;
    used.add(id);
    if (n?.id) idMap.set(String(n.id), id);
    return {
      id,
      label: text(n?.label || 'Unnamed', 80),
      type: NODE_TYPES.includes(n?.type) ? n.type : 'concept',
      media: MEDIA.includes(n?.media) ? n.media : inferMedia(n),
      image_url: /^https?:\/\/\S{8,}$/i.test(String(n?.image_url || '')) ? text(n.image_url, 600) : '',
      image_origin: '',
      artifact: text(n?.artifact, 300),
      visual_features: text(n?.visual_features, 500),
      lineage: text(n?.lineage, 500),
      evidence: text(n?.evidence, 600),
      source: text(n?.source, 200),
      source_url: /^https?:\/\//.test(String(n?.source_url || '')) ? text(n.source_url, 500) : '',
      significance: text(n?.significance, 600),
    };
  });

  const ids = new Set(nodes.map((n) => n.id));
  const resolve = (value: any) => {
    const key = String(value || '');
    return idMap.get(key) || slug(key, 0);
  };

  const edges = (Array.isArray(raw?.edges) ? raw.edges : [])
    .map((e: any) => ({
      source: resolve(e?.source),
      target: resolve(e?.target),
      relation: text(e?.relation || 'linked to', 80),
      trail: TRAILS.includes(e?.trail) ? e.trail : inferTrail(e),
      confidence: Math.max(0, Math.min(1, Number(e?.confidence ?? 0.5))),
      note: text(e?.note, 400),
      shared_features: text(e?.shared_features, 400),
      differing_features: text(e?.differing_features, 400),
      citation: text(e?.citation, 240),
      citation_url: /^https?:\/\//.test(String(e?.citation_url || '')) ? text(e.citation_url, 500) : '',
    }))
    .filter((e) => ids.has(e.source) && ids.has(e.target) && e.source !== e.target)
    .slice(0, 60);

  const sources = (Array.isArray(raw?.sources) ? raw.sources : [])
    .map((s: any) => ({ title: text(s?.title, 160), url: text(s?.url, 500) }))
    .filter((s) => s.title)
    .slice(0, 12);

  const verdict = {
    level: LEVELS.includes(raw?.verdict?.level) ? raw.verdict.level : 'generic_motif',
    statement: text(raw?.verdict?.statement, 700),
    what_would_change_it: text(raw?.verdict?.what_would_change_it, 700),
  };
  if (!verdict.statement) verdict.statement = text(raw?.thesis, 700);

  return {
    thesis: text(raw?.thesis, 400),
    summary: text(raw?.summary, 1600),
    confidence: ['speculative', 'moderate', 'strong'].includes(raw?.confidence) ? raw.confidence : 'moderate',
    verdict,
    nodes,
    edges,
    sources,
  };
}

const IMAGE_UA = { 'User-Agent': 'PatternDecoder/1.0 (symbolic pattern research)' };
const MAX_IMAGE_BYTES = 4_000_000;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|svg|avif)(\?|$)/i;

async function fetchWithTimeout(url: string, headers: Record<string, string>, ms = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { headers, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImage(url: string) {
  try {
    const response = await fetchWithTimeout(url, IMAGE_UA);
    if (!response.ok) return { status: response.status };
    const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!type.startsWith('image/')) return { status: response.status, notImage: true };
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return { status: response.status, unusable: true };
    return { status: response.status, type, bytes };
  } catch {
    return { status: 0 };
  }
}

async function storeImage(base44: any, node: any, bytes: Uint8Array, type: string) {
  const ext = (type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'png';
  const file = new File([bytes], `${node.id || 'artifact'}.${ext}`, { type });
  const uploaded = await base44.asServiceRole.integrations.Core.UploadPublicFile({ file });
  return uploaded?.file_url || '';
}

async function fetchPage(url: string) {
  try {
    const response = await fetchWithTimeout(url, { ...IMAGE_UA, Accept: 'text/html,application/xhtml+xml' }, 8000);
    if (!response.ok) return '';
    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (!/text\/html|application\/xhtml/.test(type)) return '';
    return (await response.text()).slice(0, 300000);
  } catch {
    return '';
  }
}

function metaImage(pageUrl: string, html: string) {
  const patterns = [
    /<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image:secure_url["']/i,
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (!match?.[1]) continue;
    try {
      return new URL(match[1].replace(/&amp;/g, '&'), pageUrl).toString();
    } catch {
      // try the next pattern
    }
  }
  return '';
}

// Keep the model's own image link when it resolves to a real image file.
async function verifyModelImage(base44: any, node: any) {
  if (!node.image_url) return;
  const original = node.image_url;
  const result = await fetchImage(original);
  if (result.bytes && result.type) {
    const stored = await storeImage(base44, node, result.bytes, result.type);
    if (stored) {
      node.image_url = stored;
      node.image_origin = 'artifact';
    }
    return;
  }
  // A missing file or a web page is not an image; drop it. Refusals may still
  // render in a browser, so those links stay.
  if (result.status === 404 || result.status === 410 || result.notImage) node.image_url = '';
}

// No artefact image: fall back to the pictures the source page publishes itself.
async function imageFromSource(base44: any, node: any) {
  if (node.image_url || !node.source_url) return;
  if (IMAGE_EXT.test(node.source_url)) return;
  const html = await fetchPage(node.source_url);
  if (!html) return;
  const candidate = metaImage(node.source_url, html);
  if (!candidate) return;
  const result = await fetchImage(candidate);
  if (!result.bytes || !result.type) return;
  const stored = await storeImage(base44, node, result.bytes, result.type);
  if (stored) {
    node.image_url = stored;
    node.image_origin = 'source';
  }
}

async function attachMedia(base44: any, nodes: any[]) {
  for (let i = 0; i < nodes.length; i += 6) {
    await Promise.allSettled(nodes.slice(i, i + 6).map((node) => verifyModelImage(base44, node)));
  }
  for (let i = 0; i < nodes.length; i += 6) {
    await Promise.allSettled(nodes.slice(i, i + 6).map((node) => imageFromSource(base44, node)));
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 200) : '';
    const domain = DOMAINS.includes(body?.domain) ? body.domain : 'any';
    if (query.length < 3) {
      return Response.json({ error: 'Describe the pattern you want to decode.' }, { status: 400 });
    }

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: buildPrompt(query, domain),
      add_context_from_internet: true,
      response_json_schema: ANALYSIS_SCHEMA,
    });

    const parsed = typeof result === 'string' ? JSON.parse(result) : result;
    const analysis = sanitize(parsed);

    await attachMedia(base44, analysis.nodes);

    if (analysis.nodes.length < 4 || analysis.edges.length < 3) {
      return Response.json({ error: 'No coherent map could be built for that pattern. Try a broader phrasing.' }, { status: 502 });
    }

    return Response.json({ analysis });
  } catch (error) {
    return Response.json({ error: error?.message || 'Decoding failed' }, { status: 500 });
  }
}