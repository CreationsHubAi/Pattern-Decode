import test from 'node:test';
import assert from 'node:assert/strict';
import {
  caseFor,
  assemble, attach, countStandings, dateKey, excerpts, htmlToText, mergeDocuments, quoteFound, restand, safeUrl, slugify, standing, videoRef, weight,
} from '../base44/shared/topic.ts';
import { SAMPLE_TOPIC } from '../src/lib/sampleTopic.js';
import { dateNumbers, gematria, findMatches } from '../src/lib/patterns.js';

const doc = (id, over = {}) => ({
  id, title: id, kind: 'reference', origin: 'web', url: `https://${id}.example.org/page`, status: 'ok',
  passages: [{ text: 'The walls of which are brick and the roof steel and glass.', check: 'found' }],
  ...over,
});

test('a quote is matched through curly quotes, line breaks and hyphenation', () => {
  const page = htmlToText('<p>All the main buildings are finished in staff, except the <b>Parthenon</b>,\n the walls of which are brick &amp; the roof steel and glass.</p><script>brick()</script>');
  assert.ok(quoteFound('except the Parthenon, the walls of which are brick', page));
  assert.ok(quoteFound('finished in staff ... the roof steel and glass', page));
  assert.ok(!quoteFound('the walls of which are granite', page));
  assert.ok(!quoteFound('brick', page), 'too short to count');
  assert.ok(!quoteFound('the roof steel and glass ... finished in staff', page), 'pieces must be in order');
});


test('full weight needs two independent publishers and a confirmed quote', () => {
  const two = [doc('a'), doc('b')];
  assert.equal(weight(['a', 'b'], two), 2);
  assert.equal(weight(['a'], two), 1);
  assert.equal(weight([], two), 0);
  const samePublisher = [doc('a'), doc('b', { url: 'https://www.a.example.org/other' })];
  assert.equal(weight(['a', 'b'], samePublisher), 1);
  const unconfirmed = [doc('a', { passages: [{ text: 'x', check: 'unchecked' }] }), doc('b', { passages: [] })];
  assert.equal(weight(['a', 'b'], unconfirmed), 1);
});

test('opinion, dead links and contributed files cannot carry a claim on their own', () => {
  const docs = [doc('a', { kind: 'social' }), doc('b', { kind: 'commentary' }), doc('c', { status: 'dead' })];
  assert.equal(weight(['a', 'b', 'c'], docs), 0);
  const withFile = [doc('a'), doc('u', { origin: 'contributed', kind: 'upload', url: '', file: 'https://files.example.org/letter.jpg' })];
  assert.equal(weight(['u'], withFile), 1, 'a contributed scan can back a claim');
  assert.equal(weight(['a', 'u'], withFile), 1, 'but it is not a second independent source');
  assert.equal(weight(['a', 'b', 'u'], [...withFile, doc('b')]), 2);
});

test('a claim stands where its sources put it', () => {
  const docs = [doc('a'), doc('b'), doc('c'), doc('d'), doc('o', { kind: 'commentary' })];
  const at = (supports, disputes, inferred = false) => standing({ supports, disputes, inferred }, docs).standing;
  assert.equal(at(['a', 'b'], []), 'established');
  assert.equal(at(['a', 'b'], ['c']), 'conflicted', 'a single dispute is enough to keep it open');
  assert.equal(at(['a'], ['c']), 'conflicted');
  assert.equal(at(['a'], []), 'lead', 'one source is a lead, not a fact');
  assert.equal(at([], []), 'lead');
  assert.equal(at([], ['c']), 'lead', 'one source against is not a rejection');
  assert.equal(at([], ['c', 'd']), 'rejected');
  assert.equal(at([], ['c', 'o']), 'lead', 'opinion does not count against a claim either');
  assert.equal(at(['a', 'b'], [], true), 'lead', 'an inference has no support until a document states it');
  assert.equal(at(['a', 'b'], ['c', 'd'], true), 'rejected');
  assert.match(standing({ supports: ['a'], disputes: [] }, docs).note, /second independent source/);
});

test('only public web addresses are opened', () => {
  assert.equal(safeUrl('https://archive.org/details/x'), 'https://archive.org/details/x');
  for (const bad of ['http://localhost/x', 'http://127.0.0.1/', 'file:///etc/passwd', 'https://user:pw@site.org/', 'http://[::1]/', 'javascript:alert(1)', 'https://intranet/']) {
    assert.equal(safeUrl(bad), '', bad);
  }
});

test('the same page found by two searches is one document; searches take turns', () => {
  const merged = mergeDocuments([
    [{ title: 'A', url: 'https://www.site.org/a/', passages: ['one two three four'] }, { title: 'C', url: 'https://c.org/c', passages: [] }],
    [{ title: 'A again', url: 'https://site.org/a#top', passages: ['five six seven eight'] }, { title: 'B', url: 'https://b.org/b', passages: [] }],
    [{ title: 'no address', url: 'not a url', passages: [] }],
  ]);
  assert.deepEqual(merged.map((d) => d.title), ['A', 'C', 'B']);
  assert.equal(merged[0].passages.length, 2);
  assert.equal(merged[0].passages[0].check, 'unchecked');
});

test('excerpts favour the passage where the search words meet', () => {
  const filler = 'lorem ipsum dolor sit amet '.repeat(40);
  const body = `${filler} a granite shaft thirty-six feet high ${filler} except the Parthenon, the walls of which are brick ${filler}`;
  const found = excerpts(body, ['Parthenon', 'brick', 'granite'], 2, 200, 2);
  assert.equal(found.length, 1);
  assert.match(found[0], /Parthenon, the walls of which are brick/);
});

test('video links resolve to a provider', () => {
  assert.deepEqual(videoRef('https://youtu.be/35qIPABIXTQ?t=3'), { provider: 'youtube', id: '35qIPABIXTQ' });
  assert.deepEqual(videoRef('https://www.youtube.com/watch?v=35qIPABIXTQ&vl=en'), { provider: 'youtube', id: '35qIPABIXTQ' });
  assert.equal(videoRef('https://archive.org/details/some-film').id, 'some-film');
  assert.equal(videoRef('https://example.org/video').provider, 'link');
});


test('dates sort by what they contain', () => {
  assert.equal(dateKey('1953-04-13'), 19530413);
  assert.equal(dateKey('1953-04'), 19530400);
  assert.equal(dateKey('c. 1897'), 18970000);
  assert.equal(dateKey('13 April 1953'), 19530413);
  assert.equal(dateKey('undated'), 0);
  assert.equal(slugify('The “Parthenon” was FIRE-proof!'), 'the-parthenon-was-fire-proof');
});

test('assemble drops what the sources do not back up', () => {
  const docs = [doc('d1', { kind: 'primary' }), doc('d2')];
  const videos = [{ id: 'v1', title: 'clip', url: 'https://x.org/v' }, { id: 'v2', title: 'other', url: 'https://x.org/w' }];
  const out = assemble({
    where_it_stands: 'w', summary: 's', other_side: 'a', origin: 'o', kernel: 'k', leads: ['read the file'],
    claims: [
      { text: 'Brick walls', role: 'theory', inferred: false, reason: 'r', supports: ['d1', 'd2', 'd9'] },
      { text: 'Deliberately hidden', role: 'theory', inferred: true, reason: 'r', supports: ['d1', 'd2'] },
      { text: 'It burned down', role: 'nonsense', reason: 'r', supports: [], disputes: ['d1', 'd2'] },
    ],
    comparisons: [
      { title: 'real', a: { doc: 'd1', quote: 'the walls of which are brick' }, b: { doc: 'd2', quote: 'the roof steel and glass' }, conflict: 'c' },
      { title: 'invented quote', a: { doc: 'd1', quote: 'built entirely of granite blocks' }, b: { doc: 'd2', quote: 'the roof steel and glass' }, conflict: 'c' },
      { title: 'same doc', a: { doc: 'd1', quote: 'the walls of which are brick' }, b: { doc: 'd1', quote: 'the roof steel and glass' }, conflict: 'c' },
    ],
    entities: [{ name: 'Parthenon', type: 'work' }, { name: 'W. C. Smith', type: 'person' }],
    links: [
      { source: 'W. C. Smith', target: 'Parthenon', relation: 'designed', docs: ['d1'] },
      { source: 'Parthenon', target: 'w. c. smith', relation: 'credited to', docs: ['d1', 'd2'] },
      { source: 'W. C. Smith', target: 'Nobody', relation: 'x' },
    ],
    events: [
      { date: '1920', title: 'Rebuild begins', docs: ['d2'], claims: ['c1', 'c9'], entities: ['Parthenon', 'Nobody'] },
      { date: '1897-05-01', title: 'Exposition opens', docs: ['d1'] },
      { date: 'some time ago', title: 'Undated' },
    ],
    places: [
      { name: 'Nashville', lat: 36.15, lng: -86.81, claims: ['c1', 'c7'] },
      { name: 'Nowhere', lat: 0, lng: 0 },
      { name: 'Bad', lat: 123, lng: 5 },
      { name: 'Athens', lat: 37.97, lng: 23.73 },
    ],
    routes: [{ from: 'Athens', to: 'Nashville', label: 'copied', docs: ['d1', 'd2'] }, { from: 'Athens', to: 'Nowhere', label: 'x' }],
    footage: [{ id: 'v1', verification: 'verified', place: 'Nashville' }, { id: 'v2', relevant: false }],
  }, docs, videos);

  assert.deepEqual(out.claims.map((c) => c.standing), ['established', 'lead', 'rejected']);
  assert.deepEqual(out.claims.map((c) => c.role), ['theory', 'theory', 'record']);
  assert.deepEqual(out.claims[0].supports, ['d1', 'd2']);
  assert.deepEqual(out.counts, { established: 1, conflicted: 0, rejected: 1, lead: 1 });
  assert.deepEqual(out.comparisons.map((c) => c.title), ['real']);
  assert.deepEqual(out.links.map((l) => l.standing), ['lead', 'established'], 'one source is a lead');
  assert.deepEqual(out.events.map((e) => e.title), ['Exposition opens', 'Rebuild begins'], 'in date order, undated dropped');
  assert.deepEqual(out.events[1].claims, ['c1']);
  assert.deepEqual(out.events[1].entities, ['e1']);
  assert.deepEqual(out.places.map((p) => p.name), ['Nashville', 'Athens']);
  assert.deepEqual(out.places[0].claims, ['c1']);
  assert.deepEqual(out.routes, [{ from: 'p2', to: 'p1', label: 'copied', docs: ['d1', 'd2'], standing: 'established' }]);
  assert.equal(out.videos.length, 1);
  assert.equal(out.videos[0].verification, 'reported', 'verified footage must name who verified it');
  assert.equal(out.videos[0].place, 'p1');
  assert.equal(out.other_side, 'a');
  assert.deepEqual(out.leads, ['read the file']);
});

test('a contributed source moves the claims it bears on, and only those', () => {
  const topic = {
    sources: [doc('d1'), doc('d2')],
    claims: [
      { id: 'c1', text: 'One source so far', role: 'theory', inferred: false, supports: ['d1'], disputes: [] },
      { id: 'c2', text: 'An inference', role: 'theory', inferred: true, supports: [], disputes: [] },
      { id: 'c3', text: 'Untouched', role: 'record', inferred: false, supports: ['d1', 'd2'], disputes: [] },
    ],
    links: [{ source: 'e1', target: 'e2', relation: 'funded', docs: ['d2'] }],
  };
  assert.deepEqual(restand(topic).claims.map((c) => c.standing), ['lead', 'lead', 'established']);

  const added = { ...topic, sources: [...topic.sources, doc('d3')] };
  added.claims = attach(added, 'd3', {
    claims: [
      { claim: 'c1', stance: 'supports' },
      { claim: 'c2', stance: 'supports', states_it: true },
      { claim: 'c3', stance: 'disputes' },
      { claim: 'c3', stance: 'supports' },
      { claim: 'c99', stance: 'supports' },
    ],
    new_lead: 'A new checkable claim',
  });
  const after = restand(added);
  assert.deepEqual(after.claims.map((c) => c.standing), ['established', 'lead', 'conflicted', 'lead']);
  assert.equal(after.claims[1].inferred, false, 'stated outright: no longer a bare inference');
  assert.equal(after.claims[3].id, 'c4');
  assert.deepEqual(after.claims[3].supports, ['d3']);
  assert.deepEqual(after.counts, countStandings(after.claims));

  // Taking the source back puts everything where it was.
  const removed = restand({ ...added, sources: topic.sources });
  assert.deepEqual(removed.claims.slice(0, 3).map((c) => c.standing), ['lead', 'lead', 'established']);
  assert.deepEqual(removed.claims[0].supports, ['d1']);
});

test('the worked example stands where the rules put it', () => {
  const again = restand(SAMPLE_TOPIC);
  assert.deepEqual(SAMPLE_TOPIC.claims.map((c) => c.standing), again.claims.map((c) => c.standing));
  assert.deepEqual(SAMPLE_TOPIC.counts, again.counts);
  assert.deepEqual(SAMPLE_TOPIC.links.map((l) => l.standing), again.links.map((l) => l.standing));
});

test('gematria ciphers give the standard values', () => {
  assert.deepEqual(gematria('Truth'), { ordinal: 87, reduction: 24, reverse: 48, reverse_reduction: 30 });
  assert.equal(gematria('Zeus').ordinal, 71);
  assert.equal(gematria('The Parthenon!').ordinal, gematria('theparthenon').ordinal, 'only letters count');
  assert.equal(gematria('1897'), null, 'nothing to count without letters');
});

test('date numerology and shared numbers', () => {
  const n = dateNumbers('1897-05-01');
  assert.equal(n.full, 5 + 1 + 18 + 97);
  assert.equal(n.digits, 5 + 1 + 1 + 8 + 9 + 7);
  assert.equal(n.short, 5 + 1 + 97);
  assert.equal(n.day_of_year, 121);
  assert.equal(n.days_left, 244);
  assert.equal(dateNumbers('1897'), null, 'a bare year has no day to count');
  const matches = findMatches([
    { id: 'a', label: 'Truth', kind: 'name' },
    { id: 'b', label: 'Hurtt', kind: 'name' },
    { id: 'c', label: 'Qq', kind: 'name' },
  ]);
  const hit = matches.find((m) => m.items.some((i) => i.id === 'a') && m.items.some((i) => i.id === 'b'));
  assert.ok(hit, 'two names with the same letters share a value');
  assert.ok(matches.every((m) => new Set(m.items.map((i) => i.id)).size >= 2));
});

test('the case for a claim is an argument, never evidence', () => {
  const docs = [doc('d1', { kind: 'primary' }), doc('d2')];
  const cited = (ids) => (ids || []).filter((id) => ['d1', 'd2'].includes(id));
  const out = caseFor({
    argument: 'a',
    points: [
      { text: 'stated', kind: 'fact', docs: ['d1', 'd9'] },
      { text: 'a fact with no document behind it', kind: 'fact', docs: ['d9'] },
      { text: 'missing record', kind: 'gap' },
      { text: 'odd', kind: 'proof' },
      { text: '' },
    ],
  }, cited);
  assert.deepEqual(out.points.map((p) => p.kind), ['fact', 'reasoning', 'gap', 'reasoning']);
  assert.deepEqual(out.points[0].docs, ['d1']);
  assert.equal(caseFor({}, cited), null);

  const bare = { supports: [], disputes: ['d1', 'd2'], inferred: false };
  const argued = { ...bare, case_for: { argument: 'a strong argument', points: [{ text: 'x', kind: 'fact', docs: ['d1', 'd2'] }] } };
  assert.equal(standing(argued, docs).standing, standing(bare, docs).standing);

  const built = assemble({ claims: [{ text: 'T', role: 'theory', inferred: false, reason: 'r', case_for: { argument: 'because', points: [{ text: 'p', kind: 'fact', docs: ['d1'] }] } }] }, docs, []);
  assert.equal(built.claims[0].case_for.argument, 'because');
  assert.equal(built.claims[0].standing, 'lead');
});
