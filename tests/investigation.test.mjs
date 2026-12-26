import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assemble, enforceGrade, excerpts, htmlToText, isContradicted, mergeDocuments, quoteFound, safeUrl, theoryVerdict, videoRef,
} from '../base44/shared/investigation.ts';
import { SAMPLE_CASE } from '../src/lib/sampleCase.js';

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

test('Verified needs two independent publishers and a confirmed quote', () => {
  const two = [doc('a'), doc('b')];
  assert.equal(enforceGrade('verified', ['a', 'b'], two).grade, 'verified');
  assert.equal(enforceGrade('verified', ['a'], two).grade, 'debated');
  const samePublisher = [doc('a'), doc('b', { url: 'https://www.a.example.org/other' })];
  assert.equal(enforceGrade('verified', ['a', 'b'], samePublisher).grade, 'debated');
  const unconfirmed = [doc('a', { passages: [{ text: 'x', check: 'unchecked' }] }), doc('b', { passages: [] })];
  assert.equal(enforceGrade('verified', ['a', 'b'], unconfirmed).grade, 'debated');
});

test('opinion, dead links and pasted documents cannot carry a grade on their own', () => {
  const docs = [doc('a', { kind: 'social' }), doc('b', { kind: 'commentary' }), doc('c', { status: 'dead' })];
  assert.equal(enforceGrade('verified', ['a', 'b', 'c'], docs).grade, 'speculation');
  assert.equal(enforceGrade('debated', [], docs).grade, 'speculation');
  const pasted = [doc('a'), doc('u', { origin: 'upload', kind: 'upload', url: '' })];
  assert.equal(enforceGrade('verified', ['a', 'u'], pasted).grade, 'debated');
  assert.equal(enforceGrade('debated', ['u'], pasted).grade, 'debated');
  assert.equal(enforceGrade('speculation', ['a'], pasted).grade, 'speculation');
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

test('assemble drops what the documents do not back up', () => {
  const docs = [doc('d1', { kind: 'primary' }), doc('d2')];
  const videos = [{ id: 'v1', title: 'clip', url: 'https://x.org/v' }, { id: 'v2', title: 'other', url: 'https://x.org/w' }];
  const out = assemble({
    finding: 'f', summary: 's', case_against: 'a',
    claims: [
      { text: 'Brick walls', grade: 'verified', reason: 'r', supports: ['d1', 'd2', 'd9'] },
      { text: 'Deliberately hidden', grade: 'verified', reason: 'r', supports: [] },
    ],
    contradictions: [
      { title: 'real', a: { doc: 'd1', quote: 'the walls of which are brick' }, b: { doc: 'd2', quote: 'the roof steel and glass' }, conflict: 'c' },
      { title: 'invented quote', a: { doc: 'd1', quote: 'built entirely of granite blocks' }, b: { doc: 'd2', quote: 'the roof steel and glass' }, conflict: 'c' },
      { title: 'same doc', a: { doc: 'd1', quote: 'the walls of which are brick' }, b: { doc: 'd1', quote: 'the roof steel and glass' }, conflict: 'c' },
    ],
    entities: [{ name: 'Parthenon', type: 'work' }, { name: 'W. C. Smith', type: 'person' }],
    links: [
      { source: 'W. C. Smith', target: 'Parthenon', relation: 'designed', grade: 'verified', docs: ['d1'] },
      { source: 'W. C. Smith', target: 'Nobody', relation: 'x', grade: 'verified' },
    ],
    places: [
      { name: 'Nashville', lat: 36.15, lng: -86.81, claims: ['c1', 'c7'] },
      { name: 'Nowhere', lat: 0, lng: 0 },
      { name: 'Bad', lat: 123, lng: 5 },
      { name: 'Athens', lat: 37.97, lng: 23.73 },
    ],
    routes: [{ from: 'Athens', to: 'Nashville', label: 'copied', grade: 'verified', docs: ['d1', 'd2'] }, { from: 'Athens', to: 'Nowhere', label: 'x' }],
    footage: [{ id: 'v1', verification: 'verified', place: 'Nashville' }, { id: 'v2', relevant: false }],
  }, docs, videos);

  assert.deepEqual(out.claims.map((c) => c.grade), ['verified', 'speculation']);
  assert.deepEqual(out.claims.map((c) => c.role), ['record', 'record'], 'a claim is the theory\'s only when marked so');
  assert.equal(out.verdict, 'unrated');
  assert.deepEqual(out.claims[0].supports, ['d1', 'd2']);
  assert.match(out.claims[1].grade_note, /Moved down/);
  assert.deepEqual(out.contradictions.map((c) => c.title), ['real']);
  assert.equal(out.links.length, 1);
  assert.equal(out.links[0].grade, 'debated', 'one source is not Verified');
  assert.deepEqual(out.places.map((p) => p.name), ['Nashville', 'Athens']);
  assert.deepEqual(out.places[0].claims, ['c1']);
  assert.deepEqual(out.routes, [{ from: 'p2', to: 'p1', label: 'copied', grade: 'verified' }]);
  assert.equal(out.videos.length, 1);
  assert.equal(out.videos[0].verification, 'reported', 'verified footage must name who verified it');
  assert.equal(out.videos[0].place, 'p1');
});

test('a claim is contradicted only when the documents against it would verify a claim', () => {
  const docs = [doc('a'), doc('b'), doc('c', { kind: 'commentary' })];
  assert.equal(isContradicted('speculation', ['a', 'b'], docs), true);
  assert.equal(isContradicted('speculation', ['a'], docs), false, 'one source is not enough');
  assert.equal(isContradicted('speculation', ['a', 'c'], docs), false, 'opinion does not count');
  assert.equal(isContradicted('debated', ['a', 'b'], docs), false, 'a backed claim is contested, not contradicted');
});

test('the verdict is counted from the theory\'s own claims', () => {
  const t = (grade, contradicted = false) => ({ role: 'theory', grade, contradicted });
  const r = (grade) => ({ role: 'record', grade, contradicted: false });
  assert.equal(theoryVerdict([r('verified'), r('verified')]), 'unrated');
  assert.equal(theoryVerdict([t('verified'), t('verified'), t('debated')]), 'confirmed');
  assert.equal(theoryVerdict([t('verified'), t('verified'), t('speculation', true)]), 'partly', 'a contradicted claim rules out confirmed');
  assert.equal(theoryVerdict([t('verified')]), 'partly', 'one verified claim is not a confirmed theory');
  assert.equal(theoryVerdict([t('verified'), t('speculation'), t('speculation')]), 'partly');
  assert.equal(theoryVerdict([t('debated'), t('speculation')]), 'contested');
  assert.equal(theoryVerdict([t('speculation'), t('speculation')]), 'unsupported');
  assert.equal(theoryVerdict([t('speculation', true), t('speculation')]), 'contradicted');
  assert.equal(theoryVerdict([t('speculation', true), t('debated'), t('speculation')]), 'contested');
  assert.equal(theoryVerdict([t('speculation', true), r('verified'), r('verified')]), 'contradicted', 'the established account does not move it');
});

test('assemble marks the theory\'s claims, what contradicts them, and the verdict', () => {
  const docs = [doc('d1'), doc('d2')];
  const out = assemble({
    finding: 'f', summary: 's', case_against: 'a', origin: 'o', kernel: 'k',
    claims: [
      { text: 'It was staged', role: 'theory', grade: 'debated', reason: 'r', supports: [], disputes: ['d1', 'd2'] },
      { text: 'It happened as reported', role: 'record', grade: 'verified', reason: 'r', supports: ['d1', 'd2'] },
      { text: 'Unlabelled', role: 'nonsense', grade: 'speculation', reason: 'r' },
    ],
  }, docs, []);
  assert.deepEqual(out.claims.map((c) => c.role), ['theory', 'record', 'record']);
  assert.deepEqual(out.claims.map((c) => c.contradicted), [true, false, false]);
  assert.equal(out.verdict, 'contradicted');
  assert.equal(out.origin, 'o');
  assert.equal(out.kernel, 'k');
});

test('the worked example carries the verdict the rules give it', () => {
  assert.equal(SAMPLE_CASE.verdict, theoryVerdict(SAMPLE_CASE.claims));
  for (const claim of SAMPLE_CASE.claims) {
    assert.equal(claim.contradicted, isContradicted(claim.grade, claim.disputes, SAMPLE_CASE.documents), claim.id);
  }
});
