import { toneColor, STANDING, ENTITY } from "@/lib/standing";

const CLAIM = { w: 232, h: 124 };
const SOURCE = { w: 208, h: 92 };
const ROOT = { w: 340, h: 104 };
const GAP = 22;

const row = (items, size, y, startX = 0) => items.map((item, i) => ({ ...item, x: startX + i * (size.w + GAP), y, ...size }));
const span = (count, size) => (count ? count * size.w + (count - 1) * GAP : 0);

// The evidence tree: the theory at the top, the claims it breaks into below it, and under each
// claim the sources that back it (green lines) or dispute it (red lines).
export function treeLayout(topic, shown) {
  const claims = (topic.claims || []).filter((c) => shown.has(c.standing));
  const theory = claims.filter((c) => c.role === "theory");
  const record = claims.filter((c) => c.role !== "theory");
  const ordered = [...theory, ...record];
  const claimIndex = new Map(ordered.map((c, i) => [c.id, i]));

  // A source sits under the middle of the claims it bears on.
  const used = (topic.sources || [])
    .map((doc) => {
      const at = ordered.filter((c) => (c.supports || []).includes(doc.id) || (c.disputes || []).includes(doc.id)).map((c) => claimIndex.get(c.id));
      return { doc, centre: at.length ? at.reduce((a, b) => a + b, 0) / at.length : null };
    })
    .filter((s) => s.centre !== null)
    .sort((a, b) => a.centre - b.centre);

  const claimWidth = span(ordered.length, CLAIM) + (theory.length && record.length ? 40 : 0);
  // Many sources go on two staggered rows so the tree stays readable.
  const twoRows = used.length > 8;
  const perRow = twoRows ? Math.ceil(used.length / 2) : used.length;
  const sourceWidth = span(perRow, SOURCE) + (twoRows ? (SOURCE.w + GAP) / 2 : 0);
  const width = Math.max(claimWidth, sourceWidth, ROOT.w);

  const nodes = [{ id: "root", kind: "root", x: (width - ROOT.w) / 2, y: 0, ...ROOT, color: "hsl(var(--primary))" }];
  const claimY = ROOT.h + 96;
  let x = (width - claimWidth) / 2;
  for (const claim of ordered) {
    if (claim === record[0] && theory.length) x += 40;
    nodes.push({ id: claim.id, kind: "claim", claim, x, y: claimY, ...CLAIM, color: toneColor(STANDING[claim.standing].tone) });
    x += CLAIM.w + GAP;
  }
  const sourceY = claimY + CLAIM.h + 110;
  const startX = (width - sourceWidth) / 2;
  used.forEach(({ doc }, i) => {
    const lower = twoRows && i % 2 === 1;
    const col = twoRows ? Math.floor(i / 2) : i;
    nodes.push({
      id: doc.id, kind: "source", doc,
      x: startX + col * (SOURCE.w + GAP) + (lower ? (SOURCE.w + GAP) / 2 : 0),
      y: sourceY + (lower ? SOURCE.h + 46 : 0),
      ...SOURCE, color: "hsl(var(--muted-foreground))",
    });
  });

  const edges = [];
  for (const claim of ordered) {
    edges.push({ id: `root>${claim.id}`, from: "root", to: claim.id, color: toneColor(STANDING[claim.standing].tone), dashed: claim.standing === "lead" });
    for (const id of claim.supports || []) edges.push({ id: `${claim.id}>${id}`, from: claim.id, to: id, color: "hsl(var(--st-established))", label: "backs" });
    for (const id of claim.disputes || []) edges.push({ id: `${claim.id}>${id}`, from: claim.id, to: id, color: "hsl(var(--st-rejected))", label: "disputes" });
  }
  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: edges.filter((e) => ids.has(e.to)), theoryCount: theory.length, recordCount: record.length };
}

function simulate(count, links) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const angle = i * 2.399963229728653;
    const radius = 90 + 52 * Math.sqrt(i);
    points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  }
  for (let step = 0; step < 300; step += 1) {
    const cooling = 1 - step / 330;
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        let dx = points[i].x - points[j].x;
        let dy = points[i].y - points[j].y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 1) {
          dx = 0.6 + (i % 3) * 0.2;
          dy = 0.6 + (j % 3) * 0.2;
          distSq = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(distSq);
        const force = (3400 / distSq) * cooling;
        points[i].x += (dx / dist) * force;
        points[i].y += (dy / dist) * force;
        points[j].x -= (dx / dist) * force;
        points[j].y -= (dy / dist) * force;
      }
    }
    for (const [a, b] of links) {
      const dx = points[b].x - points[a].x;
      const dy = points[b].y - points[a].y;
      const dist = Math.hypot(dx, dy) || 1;
      const force = ((dist - 118) / dist) * 0.06 * cooling;
      points[a].x += dx * force;
      points[a].y += dy * force;
      points[b].x -= dx * force;
      points[b].y -= dy * force;
    }
    for (const point of points) {
      point.x *= 0.994;
      point.y *= 0.994;
    }
  }
  return points;
}

const ENTITY_CARD = { w: 188, h: 62 };

// The connection web: people, institutions, events and works, pulled together by their links.
export function webLayout(topic, showLeads) {
  const entities = topic.entities || [];
  const links = (topic.links || []).filter((l) => showLeads || l.standing === "established");
  const index = new Map(entities.map((e, i) => [e.id, i]));
  const pairs = links.map((l) => [index.get(l.source), index.get(l.target)]).filter(([a, b]) => a !== undefined && b !== undefined);
  const points = simulate(entities.length, pairs);
  // Cards are wider than they are tall, so the web is stretched sideways to keep them apart.
  const nodes = entities.map((entity, i) => ({
    id: entity.id, kind: "entity", entity,
    x: points[i].x * 2.5 - ENTITY_CARD.w / 2, y: points[i].y * 1.35 - ENTITY_CARD.h / 2, ...ENTITY_CARD,
    color: (ENTITY[entity.type] || ENTITY.concept).color,
  }));
  const edges = links.map((link, i) => ({
    id: `l${i}`, from: link.source, to: link.target, label: link.relation, dashed: link.standing !== "established",
    color: link.standing === "established" ? "hsl(var(--st-established))" : "hsl(var(--st-lead))", link,
  }));
  return { nodes, edges };
}
