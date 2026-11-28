import { useMemo } from "react";

const WIDTH = 1000;
const HEIGHT = 680;
const PADDING = 96;

function simulate(count, links) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const angle = i * 2.399963229728653;
    const radius = 90 + 52 * Math.sqrt(i);
    points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  }

  const repulsion = 3400;
  const springLength = 118;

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
        const force = (repulsion / distSq) * cooling;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        points[i].x += fx;
        points[i].y += fy;
        points[j].x -= fx;
        points[j].y -= fy;
      }
    }

    for (const [a, b] of links) {
      const dx = points[b].x - points[a].x;
      const dy = points[b].y - points[a].y;
      const dist = Math.hypot(dx, dy) || 1;
      const force = ((dist - springLength) / dist) * 0.06 * cooling;
      const fx = dx * force;
      const fy = dy * force;
      points[a].x += fx;
      points[a].y += fy;
      points[b].x -= fx;
      points[b].y -= fy;
    }

    for (const point of points) {
      point.x *= 0.994;
      point.y *= 0.994;
    }
  }

  return points;
}

export default function useMapLayout(nodes, edges) {
  return useMemo(() => {
    const list = Array.isArray(nodes) ? nodes : [];
    if (!list.length) return { positions: {}, width: WIDTH, height: HEIGHT };

    const indexOf = new Map(list.map((node, i) => [node.id, i]));
    const links = (Array.isArray(edges) ? edges : [])
      .map((edge) => [indexOf.get(edge.source), indexOf.get(edge.target)])
      .filter((pair) => pair[0] !== undefined && pair[1] !== undefined && pair[0] !== pair[1]);

    const points = simulate(list.length, links);

    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);
    const scale = Math.min((WIDTH - PADDING * 2) / spanX, (HEIGHT - PADDING * 2) / spanY, 1.6);

    const positions = {};
    list.forEach((node, i) => {
      positions[node.id] = {
        x: (points[i].x - (minX + maxX) / 2) * scale + WIDTH / 2,
        y: (points[i].y - (minY + maxY) / 2) * scale + HEIGHT / 2,
      };
    });

    return { positions, width: WIDTH, height: HEIGHT };
  }, [nodes, edges]);
}