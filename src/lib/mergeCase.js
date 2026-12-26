// Folds the result of a follow-up search into an existing case. Nothing already in the case is
// changed: new sources, claims, links, places and footage are added under fresh ids, and anything
// the case already holds (the same page, the same claim, the same name) is not added twice.

const norm = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const nextId = (list, prefix) => {
  const used = (list || []).map((item) => Number(String(item.id || "").replace(/\D/g, "")) || 0);
  let n = Math.max(0, ...used);
  return () => `${prefix}${(n += 1)}`;
};
const near = (a, b) => Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lng - b.lng) < 0.05;

export function mergeCase(base, extra, query) {
  const out = {
    documents: [...(base.documents || [])],
    claims: [...(base.claims || [])],
    contradictions: [...(base.contradictions || [])],
    entities: [...(base.entities || [])],
    links: [...(base.links || [])],
    places: [...(base.places || [])],
    routes: [...(base.routes || [])],
    videos: [...(base.videos || [])],
    open_questions: [...(base.open_questions || [])],
  };
  const added = { documents: 0, claims: 0, videos: 0 };

  // Sources: the same address (or, for pasted text, the same title) is the same source.
  const docKey = (doc) => (doc.url ? doc.url.replace(/[#?].*$/, "").replace(/\/$/, "") : `upload:${norm(doc.title)}`);
  const docId = {};
  const newDoc = nextId(out.documents, "d");
  (extra.documents || []).forEach((doc) => {
    const existing = out.documents.find((have) => docKey(have) === docKey(doc));
    if (existing) {
      docId[doc.id] = existing.id;
      const texts = new Set((existing.passages || []).map((passage) => norm(passage.text)));
      const fresh = (doc.passages || []).filter((passage) => !texts.has(norm(passage.text)));
      if (fresh.length) {
        out.documents[out.documents.indexOf(existing)] = { ...existing, passages: [...(existing.passages || []), ...fresh] };
      }
      return;
    }
    docId[doc.id] = newDoc();
    out.documents.push({ ...doc, id: docId[doc.id] });
    added.documents += 1;
  });
  const docs = (ids) => [...new Set((ids || []).map((id) => docId[id]).filter(Boolean))];

  const claimId = {};
  const newClaim = nextId(out.claims, "c");
  (extra.claims || []).forEach((claim) => {
    const existing = out.claims.find((have) => norm(have.text) === norm(claim.text));
    if (existing) {
      claimId[claim.id] = existing.id;
      return;
    }
    claimId[claim.id] = newClaim();
    out.claims.push({ ...claim, id: claimId[claim.id], supports: docs(claim.supports), disputes: docs(claim.disputes), from: query });
    added.claims += 1;
  });

  const newContradiction = nextId(out.contradictions, "x");
  (extra.contradictions || []).forEach((item) => {
    const a = docId[item.a?.doc];
    const b = docId[item.b?.doc];
    if (!a || !b) return;
    if (out.contradictions.some((have) => norm(have.a?.quote) === norm(item.a?.quote) && norm(have.b?.quote) === norm(item.b?.quote))) return;
    out.contradictions.push({ ...item, id: newContradiction(), a: { ...item.a, doc: a }, b: { ...item.b, doc: b } });
  });

  const entityId = {};
  const newEntity = nextId(out.entities, "e");
  (extra.entities || []).forEach((entity) => {
    const existing = out.entities.find((have) => norm(have.label) === norm(entity.label));
    entityId[entity.id] = existing ? existing.id : newEntity();
    if (!existing) out.entities.push({ ...entity, id: entityId[entity.id] });
  });
  (extra.links || []).forEach((link) => {
    const source = entityId[link.source];
    const target = entityId[link.target];
    if (!source || !target) return;
    if (out.links.some((have) => have.source === source && have.target === target && norm(have.relation) === norm(link.relation))) return;
    out.links.push({ ...link, source, target, docs: docs(link.docs) });
  });

  const placeId = {};
  const newPlace = nextId(out.places, "p");
  (extra.places || []).forEach((place) => {
    const claims = [...new Set((place.claims || []).map((id) => claimId[id]).filter(Boolean))];
    const index = out.places.findIndex((have) => norm(have.name) === norm(place.name) || near(have, place));
    if (index >= 0) {
      const existing = out.places[index];
      placeId[place.id] = existing.id;
      out.places[index] = { ...existing, claims: [...new Set([...(existing.claims || []), ...claims])] };
      return;
    }
    placeId[place.id] = newPlace();
    out.places.push({ ...place, id: placeId[place.id], claims });
  });
  (extra.routes || []).forEach((route) => {
    const from = placeId[route.from];
    const to = placeId[route.to];
    if (!from || !to || from === to) return;
    if (out.routes.some((have) => have.from === from && have.to === to && norm(have.label) === norm(route.label))) return;
    out.routes.push({ ...route, from, to });
  });

  const newVideo = nextId(out.videos, "v");
  (extra.videos || []).forEach((video) => {
    if (out.videos.some((have) => have.url === video.url)) return;
    out.videos.push({ ...video, id: newVideo(), place: placeId[video.place] || "" });
    added.videos += 1;
  });

  (extra.open_questions || []).forEach((question) => {
    if (!out.open_questions.some((have) => norm(have) === norm(question))) out.open_questions.push(question);
  });

  const counts = { verified: 0, debated: 0, speculation: 0 };
  out.claims.forEach((claim) => {
    counts[claim.grade in counts ? claim.grade : "speculation"] += 1;
  });

  return {
    ...out,
    grade_counts: counts,
    followups: [
      ...(base.followups || []),
      {
        query,
        date: new Date().toISOString(),
        question: extra.question || "",
        finding: extra.finding || "",
        summary: extra.summary || "",
        case_against: extra.case_against || "",
        added,
      },
    ],
  };
}
