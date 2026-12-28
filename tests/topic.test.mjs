import test from 'node:test';
import assert from 'node:assert/strict';
import {
  caseFor,
  assemble, attach, countStandings, dateKey, excerpts, extend, gettyId, htmlToText, mergeDocuments, mergeImages, postRef, postToken, quoteFound, restand, safeUrl, slugify,
  standing, videoRef, weight,
} from '../base44/shared/topic.ts';
import { checkDocument, checkImage, locImages, openverseImages } from '../base44/shared/fetch.ts';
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

// ---- Photographs from across the web ------------------------------------------------------

test('an X post and a Getty Images page are recognised by their address', () => {
  assert.deepEqual(postRef('https://x.com/someone/status/1349129669258448897?s=20'), { user: 'someone', id: '1349129669258448897' });
  assert.deepEqual(postRef('https://mobile.twitter.com/someone/status/1349129669258448897/photo/1'), { user: 'someone', id: '1349129669258448897' });
  assert.equal(postRef('https://x.com/someone'), null);
  assert.equal(postRef('https://example.org/someone/status/1349129669258448897'), null);
  assert.equal(postToken('1349129669258448897'), '39qeyy97t9x');
  assert.equal(gettyId('https://www.gettyimages.com/detail/news-photo/workers-clear-mud-from-a-street-news-photo/74917285'), '74917285');
  assert.equal(gettyId('https://www.gettyimages.co.uk/detail/74917285'), '74917285');
  assert.equal(gettyId('https://www.gettyimages.com/photos/mud-flood'), '');
  assert.equal(gettyId('https://example.org/detail/74917285'), '');
});

test('photographs are merged in turn, and the same picture or page counts once', () => {
  const photo = (n, over = {}) => ({ url: `https://site${n}.example.org/p`, file: `https://img.example.org/${n}.jpg`, title: `Photo ${n}`, origin: 'web', ...over });
  const merged = mergeImages([
    [photo(1), photo(2), photo(3)],
    [photo(4, { origin: 'loc' }), photo(1, { title: 'Same page again' }), photo(5, { file: 'https://img.example.org/2.jpg' })],
    [photo(6, { file: 'javascript:alert(1)' }), photo(7, { title: '' }), photo(8, { origin: 'made-up' })],
  ]);
  assert.deepEqual(merged.map((m) => m.title), ['Photo 1', 'Photo 4', 'Photo 2', 'Photo 3', 'Photo 8']);
  assert.equal(merged[1].origin, 'loc');
  assert.equal(merged[4].origin, 'web');
  assert.equal(merged[0].thumb, merged[0].file);
  assert.equal(mergeImages([[photo(1), photo(2), photo(3)]], 2).length, 2);
});

// The network is replaced by a table of addresses, so only the tracing rules are tested.
async function withWeb(pages, work) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const hit = Object.entries(pages).find(([start]) => String(url).startsWith(start));
    if (!hit) return new Response('', { status: 404 });
    const [, page] = hit;
    return new Response(typeof page.body === 'string' ? page.body : JSON.stringify(page.body), { status: page.status || 200, headers: { 'content-type': page.type || 'application/json' } });
  };
  try {
    return await work();
  } finally {
    globalThis.fetch = real;
  }
}

test('a web photograph is kept only when it can be traced to its page', async () => {
  const post = { text: 'Digging out the lower floor on Main Street', created_at: '2021-01-12T23:02:33.000Z', user: { name: 'Local History', screen_name: 'localhistory' }, mediaDetails: [{ type: 'photo', media_url_https: 'https://pbs.twimg.com/media/abc.jpg' }] };
  await withWeb({
    'https://cdn.syndication.twimg.com/tweet-result?id=1349129669258448897': { body: post },
    'https://embed.gettyimages.com/oembed': { body: { title: 'Street regrade', caption: 'Workers raise the street.', photographer: 'A. Photographer', collection: 'Archive Photos', thumbnail_url: 'https://media.gettyimages.com/id/74917285/photo/x.jpg?s=170x170' } },
    'https://news.example.org/story': { type: 'text/html', body: '<html><head><meta property="og:image" content="/lead.jpg"></head></html>' },
    'https://bare.example.org/page': { type: 'text/html', body: '<html><body>No picture here</body></html>' },
    'https://cdn.example.org/real.jpg': { type: 'image/jpeg', body: 'x' },
    'https://cdn.example.org/not-a-picture': { type: 'text/html', body: 'x' },
  }, async () => {
    const fromX = await checkImage({ url: 'https://x.com/localhistory/status/1349129669258448897', title: 'Excavated lower floor' });
    assert.equal(fromX.file, 'https://pbs.twimg.com/media/abc.jpg');
    assert.equal(fromX.credit, 'Local History (@localhistory)');
    assert.equal(fromX.date, '2021-01-12');
    assert.equal(fromX.license, 'Rights reserved');

    const fromGetty = await checkImage({ url: 'https://www.gettyimages.com/detail/news-photo/street-regrade/74917285', title: 'A street' });
    assert.equal(fromGetty.thumb, 'https://media.gettyimages.com/id/74917285/photo/x.jpg?s=170x170');
    assert.equal(fromGetty.credit, 'A. Photographer / Archive Photos / Getty Images');
    assert.equal(fromGetty.description, 'Workers raise the street.');

    const fromPage = await checkImage({ url: 'https://news.example.org/story', title: 'Lead picture' });
    assert.equal(fromPage.file, 'https://news.example.org/lead.jpg');

    const direct = await checkImage({ url: 'https://bare.example.org/page', title: 'Linked picture', image_url: 'https://cdn.example.org/real.jpg' });
    assert.equal(direct.file, 'https://cdn.example.org/real.jpg');

    assert.equal(await checkImage({ url: 'https://bare.example.org/page', title: 'No picture', image_url: 'https://cdn.example.org/not-a-picture' }), null);
    assert.equal(await checkImage({ url: 'https://gone.example.org/page', title: 'Dead page', image_url: 'https://cdn.example.org/real.jpg' }), null);
    assert.equal(await checkImage({ url: 'https://x.com/nobody/status/1111111111111111111', title: 'Missing post' }), null);
  });
});

test('an X post is checked against its own words', async () => {
  const post = { text: 'The first floor of the courthouse was filled in when the street was raised in 1889.', created_at: '2020-05-01T10:00:00.000Z', user: { name: 'Archive', screen_name: 'cityarchive' }, mediaDetails: [] };
  await withWeb({ 'https://cdn.syndication.twimg.com/tweet-result?id=1349129669258448897': { body: post } }, async () => {
    const quoted = { origin: 'web', url: 'https://x.com/cityarchive/status/1349129669258448897', author: '', date: '', passages: [{ text: 'filled in when the street was raised in 1889' }, { text: 'a great flood of mud buried the city' }] };
    await checkDocument(quoted);
    assert.equal(quoted.status, 'ok');
    assert.deepEqual(quoted.passages.map((p) => p.check), ['found']);
    assert.equal(quoted.author, 'Archive (@cityarchive)');

    const bare = { origin: 'web', url: 'https://x.com/cityarchive/status/1349129669258448897', passages: [] };
    await checkDocument(bare);
    assert.equal(bare.passages[0].text, post.text);

    const missing = { origin: 'web', url: 'https://x.com/cityarchive/status/2222222222222222222', passages: [] };
    await checkDocument(missing);
    assert.equal(missing.status, 'blocked');
  });
});

test('open archives are read into the same shape', async () => {
  await withWeb({
    'https://api.openverse.org/v1/images/': { body: { results: [{ title: 'Regrade', url: 'https://live.staticflickr.com/1/a.jpg', thumbnail: 'https://api.openverse.org/v1/images/1/thumb/', foreign_landing_url: 'https://www.flickr.com/photos/1/2', creator: 'someone', license: 'by-nc', license_version: '2.0' }, { title: 'No page' }] } },
    'https://www.loc.gov/photos/': { body: { results: [
      { title: 'Results of a regrade', date: '1909', url: 'https://www.loc.gov/item/2024693820/', image_url: ['https://tile.loc.gov/a_150px.jpg#h=97&w=150', 'https://tile.loc.gov/ar.jpg#h=413&w=640', 'https://tile.loc.gov/av.jpg#h=660&w=1024'], item: { creators: [{ title: 'Romans Photographic Co.' }] } },
      { title: 'Not online', url: 'https://www.loc.gov/item/1/', image_url: ['https://tile.loc.gov/b_150px.jpg'] },
    ] } },
  }, async () => {
    const open = await openverseImages('street regrade');
    assert.equal(open.length, 1);
    assert.equal(open[0].license, 'CC BY-NC 2.0');
    assert.equal(open[0].url, 'https://www.flickr.com/photos/1/2');
    const loc = await locImages('street regrade');
    assert.equal(loc.length, 1);
    assert.equal(loc[0].file, 'https://tile.loc.gov/av.jpg');
    assert.equal(loc[0].thumb, 'https://tile.loc.gov/ar.jpg');
    assert.equal(loc[0].credit, 'Romans Photographic Co., Library of Congress');
  });
});

// ---- Digging deeper -----------------------------------------------------------------------

test('a further round adds to a topic without renumbering what is there', () => {
  const topic = {
    sources: [doc('d1'), doc('d2')],
    claims: [{ id: 'c1', text: 'The programme was authorised in 1953.', role: 'record', inferred: false, supports: ['d1'], disputes: [] }],
    entities: [{ id: 'e1', label: 'The Agency', type: 'institution' }],
    links: [], events: [{ id: 't1', date: '1953-04-13', title: 'Programme authorised', docs: ['d1'], claims: ['c1'], entities: ['e1'] }],
    places: [], comparisons: [], leads: ['Request the file'], open_questions: [],
  };
  const fresh = [doc('d3', { passages: [{ text: 'Subproject 68 paid the institute sixty thousand dollars.', check: 'found' }] }), doc('d4')];
  const built = extend(topic, [{
    bearing: [{ claim: 'c1', supports: ['d3', 'd9'] }, { claim: 'c77', supports: ['d3'] }],
    claims: [
      { text: 'The programme was authorised in 1953.', role: 'record', inferred: false, reason: 'Already on file.' },
      { text: 'Subproject 68 funded experiments in Montreal.', role: 'record', inferred: false, reason: 'Stated in the ledger.', supports: ['d3', 'd4'], disputes: ['d3'] },
    ],
    entities: [{ name: 'the agency', type: 'institution' }, { name: 'The Institute', type: 'institution', description: 'Received the funds.' }],
    links: [{ source: 'The Agency', target: 'The Institute', relation: 'funded', docs: ['d3', 'd4'] }, { source: 'The Agency', target: 'Nobody', relation: 'knew' }],
    events: [
      { date: '1957', title: 'Subproject 68 approved', docs: ['d3'], claims: ['n2', 'c1', 'n9'], entities: ['The Institute'] },
      { date: '1953-04-13', title: 'Programme authorised' },
      { date: 'sometime', title: 'Undated' },
    ],
    places: [{ name: 'Montreal', lat: 45.5, lng: -73.57, claims: ['n1'] }, { name: 'Nowhere', lat: 0, lng: 0 }],
    comparisons: [{ title: 'The sum paid', a: { doc: 'd3', quote: 'paid the institute sixty thousand dollars' }, b: { doc: 'd1', quote: 'the walls of which are brick' }, conflict: 'Amounts differ.' }, { title: 'Invented', a: { doc: 'd3', quote: 'words that are not there' }, b: { doc: 'd1', quote: 'brick' }, conflict: 'x' }],
    leads: ['Request the file', 'Read the hearing transcript'],
  }], fresh);

  assert.deepEqual(built.sources.map((d) => d.id), ['d1', 'd2', 'd3', 'd4']);
  assert.deepEqual(built.claims.map((c) => c.id), ['c1', 'c2']);
  assert.deepEqual(built.claims[0].supports, ['d1', 'd3']);
  assert.equal(built.claims[0].standing, 'established');
  assert.deepEqual(built.claims[1].supports, ['d3', 'd4']);
  assert.deepEqual(built.claims[1].disputes, [], 'a source cannot back and dispute the same claim');
  assert.deepEqual(built.entities.map((e) => e.label), ['The Agency', 'The Institute']);
  assert.equal(built.links.length, 1);
  assert.equal(built.links[0].standing, 'established');
  assert.deepEqual(built.events.map((e) => e.id), ['t1', 't2']);
  assert.deepEqual(built.events[1].claims, ['c2', 'c1']);
  assert.deepEqual(built.places.map((p) => [p.name, p.claims]), [['Montreal', ['c1']]]);
  assert.deepEqual(built.comparisons.map((c) => c.title), ['The sum paid']);
  assert.deepEqual(built.leads, ['Request the file', 'Read the hearing transcript']);
  assert.equal(built.counts.established, 2);
});
