import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeCase } from '../src/lib/mergeCase.js';

const base = {
  documents: [{ id: 'd1', title: 'Guide', url: 'https://a.example/guide', passages: [{ text: 'Brick walls.' }] }],
  claims: [{ id: 'c1', text: 'It had brick walls.', grade: 'verified', supports: ['d1'], disputes: [] }],
  entities: [{ id: 'e1', label: 'The Parthenon', type: 'work' }],
  links: [],
  places: [{ id: 'p1', name: 'Nashville', lat: 36.15, lng: -86.81, claims: ['c1'] }],
  open_questions: ['Who built it?'],
};
const extra = {
  finding: 'The architect is named in one source.',
  documents: [
    { id: 'd1', title: 'Guide again', url: 'https://a.example/guide/', passages: [{ text: 'Brick walls.' }, { text: 'Architect, W. C. Smith.' }] },
    { id: 'd2', title: 'Museum', url: 'https://b.example/history', passages: [] },
  ],
  claims: [
    { id: 'c1', text: 'It had brick walls', grade: 'verified', supports: ['d1'], disputes: [] },
    { id: 'c2', text: 'W. C. Smith was the architect.', grade: 'debated', supports: ['d1'], disputes: ['d2'] },
  ],
  entities: [{ id: 'e1', label: 'W. C. Smith', type: 'person' }, { id: 'e2', label: 'the parthenon', type: 'work' }],
  links: [{ source: 'e1', target: 'e2', relation: 'architect of', grade: 'debated', docs: ['d1'] }],
  places: [{ id: 'p1', name: 'Centennial Park', lat: 36.151, lng: -86.812, claims: ['c2'] }],
  routes: [],
  videos: [{ id: 'v1', url: 'https://v.example/1', place: 'p1' }],
  open_questions: ['who built it', 'Where are the drawings?'],
};

test('a follow-up adds only what the case does not already hold', () => {
  const merged = mergeCase(base, extra, 'the architect');
  assert.equal(merged.documents.length, 2);
  assert.equal(merged.documents[0].passages.length, 2);
  assert.equal(merged.documents[1].id, 'd2');
  assert.equal(merged.claims.length, 2);
  assert.deepEqual(merged.claims[1], { id: 'c2', text: 'W. C. Smith was the architect.', grade: 'debated', supports: ['d1'], disputes: ['d2'], from: 'the architect' });
  assert.deepEqual(merged.followups[0].added, { documents: 1, claims: 1, videos: 1 });
  assert.deepEqual(merged.grade_counts, { verified: 1, debated: 1, speculation: 0 });
  assert.equal(merged.open_questions.length, 2);
});

test('names, places and links are joined to the ones already in the case', () => {
  const merged = mergeCase(base, extra, 'the architect');
  assert.deepEqual(merged.entities.map((e) => e.id), ['e1', 'e2']);
  assert.deepEqual(merged.links[0], { source: 'e2', target: 'e1', relation: 'architect of', grade: 'debated', docs: ['d1'] });
  assert.equal(merged.places.length, 1);
  assert.deepEqual(merged.places[0].claims, ['c1', 'c2']);
  assert.equal(merged.videos[0].place, 'p1');
});

test('the original case is not mutated', () => {
  const before = JSON.stringify(base);
  mergeCase(base, extra, 'the architect');
  assert.equal(JSON.stringify(base), before);
});
