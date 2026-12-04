import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// gatherFacts: turns a research question into a list of sourced facts (dates, names,
// reported figures) and checks the sources. It never looks for patterns itself: the
// pattern engine runs as plain code on the client, on these facts only.

const KINDS = ['date', 'name', 'number'];
const EVENT_TYPES = ['birth', 'death', 'start', 'end', 'founded', 'release', 'event', 'other'];
const PRECISIONS = ['day', 'month', 'year'];
const SOURCE_TYPES = ['reference', 'news', 'official'];
const SUBJECT_TYPES = ['person', 'organization', 'event', 'number', 'date', 'topic'];

const SCHEMA = {
  type: 'object',
  properties: {
    subject: { type: 'string' },
    subject_type: { type: 'string', enum: SUBJECT_TYPES },
    scope_note: { type: 'string' },
    facts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          entity: { type: 'string' },
          kind: { type: 'string', enum: KINDS },
          event_type: { type: 'string', enum: EVENT_TYPES },
          date: { type: 'string' },
          date_precision: { type: 'string', enum: PRECISIONS },
          text: { type: 'string' },
          value: { type: 'number' },
          unit: { type: 'string' },
          conflict_note: { type: 'string' },
          sources: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                url: { type: 'string' },
                outlet: { type: 'string' },
                type: { type: 'string', enum: SOURCE_TYPES },
              },
              required: ['url'],
            },
          },
        },
        required: ['label', 'kind'],
      },
    },
  },
  required: ['subject', 'facts'],
};

function buildPrompt(query: string) {
  return `You are the fact-gathering stage of a research tool that tests claimed date and number patterns.
Research question: "${query}"

Your job is ONLY to collect checkable facts with sources. Do not look for patterns, do not
interpret, do not mention numerology, occult meaning or significance. A separate program does
the maths on what you return.

Work out what the question is about (a person, organization, event, number, date or topic) and
collect the facts that matter for it:
- Dated events (kind "date"): births, deaths, joining or leaving a role, being hired, fired or
  rehired, foundings, releases, elections, disasters, announcements. Give the date as
  YYYY-MM-DD and say how precise it is (day, month or year). If only the month or year is
  known, use the first day and set the precision; never guess a day.
- Names (kind "name"): the full names of the people, organizations, places and events
  involved, written as they are commonly spelled. Put the name in "text".
- Reported figures (kind "number"): counts and amounts that the sources report (deaths,
  injured, magnitude, money, vote counts, ages). Put it in "value" with a "unit".
- For each fact give a short neutral "label" (e.g. "Joined Nvidia as co-founder") and the
  "entity" it is about. Use the same entity spelling for every fact about the same person or thing.

Sources:
- Every fact needs at least one source with a real, working URL you actually found. Never
  invent or guess a URL. Prefer Wikipedia, Wikidata, official records and filings, and
  established news outlets.
- Mark each source "reference" (encyclopedias, Wikidata, databases), "official" (government,
  company, court or regulator pages) or "news" (news outlets), and give the outlet name.
- For news facts, give at least two different outlets where they exist.
- If sources disagree on a date or figure, give the most common value and explain the
  disagreement in "conflict_note".
- If the question asserts something you cannot find any source for (for example a firing
  that did not happen), do NOT include it as a fact. Explain in "scope_note" that no source
  was found for it.

Real people: record only documented, public facts (dates, roles, events). Never state or
imply that anyone took part in rituals, belongs to a secret society, or was harmed on purpose.

Return between 8 and 40 facts. "scope_note" is one or two plain sentences on what was covered
and anything that could not be sourced.`;
}

function clip(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

const DATE_RE = /^-?\d{1,4}-\d{2}-\d{2}$/;

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

// Registrable-ish domain so bbc.co.uk and news.bbc.co.uk count as one outlet.
function outletKey(url: string) {
  const parts = hostOf(url).split('.');
  if (parts.length <= 2) return parts.join('.');
  const twoLevel = ['co', 'com', 'org', 'net', 'gov', 'ac', 'edu'].includes(parts[parts.length - 2]);
  return parts.slice(twoLevel ? -3 : -2).join('.');
}

function sanitize(raw: any) {
  const facts: any[] = [];
  const list = Array.isArray(raw?.facts) ? raw.facts.slice(0, 40) : [];
  for (const item of list) {
    const kind = KINDS.includes(item?.kind) ? item.kind : null;
    if (!kind) continue;
    const sources = (Array.isArray(item.sources) ? item.sources : [])
      .map((s: any) => ({
        title: clip(s?.title, 200),
        url: clip(s?.url, 600),
        outlet: clip(s?.outlet, 80),
        type: SOURCE_TYPES.includes(s?.type) ? s.type : 'news',
      }))
      .filter((s: any) => /^https?:\/\//i.test(s.url))
      .slice(0, 6);
    const fact: any = {
      id: `f${facts.length + 1}`,
      kind,
      label: clip(item.label, 200),
      entity: clip(item.entity, 120),
      event_type: EVENT_TYPES.includes(item.event_type) ? item.event_type : kind === 'date' ? 'event' : 'other',
      conflict_note: clip(item.conflict_note, 300),
      sources,
    };
    if (kind === 'date') {
      const date = clip(item.date, 12);
      if (!DATE_RE.test(date)) continue;
      fact.date = date;
      fact.date_precision = PRECISIONS.includes(item.date_precision) ? item.date_precision : 'day';
    } else if (kind === 'name') {
      fact.text = clip(item.text || item.label, 120);
      if (!fact.text) continue;
    } else {
      const value = Number(item.value);
      if (!Number.isFinite(value)) continue;
      fact.value = value;
      fact.unit = clip(item.unit, 40);
    }
    if (!fact.label) fact.label = fact.text || fact.date || String(fact.value);
    facts.push(fact);
  }
  return {
    subject: clip(raw?.subject, 160),
    subject_type: SUBJECT_TYPES.includes(raw?.subject_type) ? raw.subject_type : 'topic',
    scope_note: clip(raw?.scope_note, 600),
    facts,
  };
}

// Open each source once. "ok" pages are read and searched for the fact's year or figure;
// "blocked" pages exist but refuse automated readers (common for news sites); "dead" pages
// do not exist.
async function checkUrl(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; research-fact-check)', accept: 'text/html,*/*' },
    });
    if ([401, 403, 429, 451, 999].includes(res.status)) return { state: 'blocked', text: '' };
    if (!res.ok) return { state: 'dead', text: '' };
    const type = res.headers.get('content-type') || '';
    if (!/text|html|json|xml/i.test(type)) return { state: 'ok', text: '' };
    const reader = res.body?.getReader();
    let text = '';
    if (reader) {
      const decoder = new TextDecoder();
      while (text.length < 600000) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
      }
      reader.cancel().catch(() => {});
    }
    return { state: 'ok', text };
  } catch {
    return { state: 'dead', text: '' };
  } finally {
    clearTimeout(timer);
  }
}

function factNeedles(fact: any): string[] {
  if (fact.kind === 'date') {
    // "2026-08-16" -> "2026"; "-0500-03-15" -> "500"
    return [String(Math.abs(Number(fact.date.replace(/-\d{2}-\d{2}$/, ''))))];
  }
  if (fact.kind === 'number') return [String(fact.value), fact.value.toLocaleString('en-US')];
  return fact.text.split(/\s+/).filter((w: string) => w.length >= 3).slice(-1);
}

async function verifySources(facts: any[]) {
  const urls = [...new Set(facts.flatMap((f) => f.sources.map((s: any) => s.url)))];
  const results = new Map<string, { state: string; text: string }>();
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8);
    const checked = await Promise.all(batch.map((url) => checkUrl(url)));
    batch.forEach((url, j) => results.set(url, checked[j]));
  }

  for (const fact of facts) {
    const needles = factNeedles(fact).map((n) => n.toLowerCase());
    for (const source of fact.sources) {
      const result = results.get(source.url) || { state: 'dead', text: '' };
      source.check = result.state;
      if (result.state === 'ok' && result.text) {
        const body = result.text.toLowerCase();
        source.mentions = needles.some((n) => n && body.includes(n));
      } else {
        source.mentions = null; // could not read the page
      }
      // A source supports the fact when its page opened and mentions it, or when it exists
      // but refused automated reading (it stays marked "could not open").
      source.supports = (result.state === 'ok' && source.mentions !== false) || result.state === 'blocked';
    }

    const supporting = fact.sources.filter((s: any) => s.supports);
    const strong = supporting.some((s: any) => s.type === 'reference' || s.type === 'official');
    const newsOutlets = new Set(supporting.filter((s: any) => s.type === 'news').map((s: any) => outletKey(s.url)));

    if (fact.conflict_note) {
      fact.status = 'conflicting';
      fact.status_reason = 'Sources disagree: ' + fact.conflict_note;
    } else if (strong || newsOutlets.size >= 2) {
      fact.status = 'verified';
      fact.status_reason = strong
        ? 'Backed by a reference or official source'
        : `Reported by ${newsOutlets.size} independent outlets`;
    } else {
      fact.status = 'unverified';
      fact.status_reason = supporting.length
        ? 'Only one news outlet supports it; two independent outlets are needed'
        : 'No source that opens and supports it';
    }
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 300) : '';
    if (query.length < 3) {
      return Response.json({ error: 'Ask a question to research.' }, { status: 400 });
    }

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: buildPrompt(query),
      add_context_from_internet: true,
      response_json_schema: SCHEMA,
    });
    const parsed = typeof result === 'string' ? JSON.parse(result) : result;
    const gathered = sanitize(parsed);

    if (!gathered.facts.length) {
      return Response.json({ error: 'No sourced facts could be found for that question. Try naming a person, event or date.' }, { status: 502 });
    }

    await verifySources(gathered.facts);
    return Response.json({ ...gathered, gathered_at: new Date().toISOString() });
  } catch (error) {
    return Response.json({ error: error?.message || 'Fact gathering failed' }, { status: 500 });
  }
}
