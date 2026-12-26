import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";

const MIN = 0.25;
const MAX = 2.2;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function edgePath(a, b, shape) {
  if (shape === "tree") {
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h;
    const x2 = b.x + b.w / 2;
    const y2 = b.y;
    const mid = (y1 + y2) / 2;
    return { d: `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`, lx: (x1 + x2) / 2, ly: mid };
  }
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h / 2;
  const x2 = b.x + b.w / 2;
  const y2 = b.y + b.h / 2;
  // A slight bow, so two lines between the same pair do not sit on top of each other.
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 - (dy / len) * 18;
  const cy = (y1 + y2) / 2 + (dx / len) * 18;
  return { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, lx: (x1 + 2 * cx + x2) / 4, ly: (y1 + 2 * cy + y2) / 4 };
}

// A pan-and-zoom board of cards joined by lines. Hover a card to trace what it connects to, click
// to open it, drag it to move it. `nodes` are { id, x, y, w, h }, `edges` are { id, from, to,
// color, dashed, label }, and `renderNode(node, state)` draws a card.
export default function Canvas({ nodes, edges, shape = "tree", renderNode, selectedId, onSelect, moved, onMove, onReset, focusId, hint, trace = "direct" }) {
  const frame = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [hovered, setHovered] = useState(null);
  const [dragging, setDragging] = useState(null);
  const pointers = useRef(new Map());
  const gesture = useRef(null);

  const placed = useMemo(() => nodes.map((node) => ({ ...node, ...(moved?.[node.id] || {}) })), [nodes, moved]);
  const byId = useMemo(() => new Map(placed.map((node) => [node.id, node])), [placed]);
  const bounds = useMemo(() => {
    if (!placed.length) return { x: 0, y: 0, w: 1, h: 1 };
    const x1 = Math.min(...placed.map((n) => n.x));
    const y1 = Math.min(...placed.map((n) => n.y));
    const x2 = Math.max(...placed.map((n) => n.x + n.w));
    const y2 = Math.max(...placed.map((n) => n.y + n.h));
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }, [placed]);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return undefined;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fit = useCallback((box = bounds, maxK = 1) => {
    const pad = 56;
    const k = clamp(Math.min((size.w - pad * 2) / box.w, (size.h - pad * 2) / box.h), MIN, maxK);
    setView({ k, x: size.w / 2 - (box.x + box.w / 2) * k, y: size.h / 2 - (box.y + box.h / 2) * k });
  }, [bounds, size]);

  // Fit when the frame is measured or resized and when the set of cards changes, until the
  // reader moves the map themselves.
  const touched = useRef(false);
  const idsKey = nodes.map((n) => n.id).join(",");
  useEffect(() => {
    touched.current = false;
  }, [idsKey]);
  useEffect(() => {
    if (size.w > 0 && size.h > 0 && !touched.current) fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, size.w, size.h]);

  const focusOn = useCallback((id) => {
    const node = byId.get(id);
    if (!node) return;
    setView((current) => {
      const k = Math.max(current.k, 0.85);
      return { k, x: size.w / 2 - (node.x + node.w / 2) * k, y: size.h / 2 - (node.y + node.h / 2) * k };
    });
  }, [byId, size]);

  useEffect(() => {
    if (focusId) focusOn(focusId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  const zoomAt = useCallback((factor, cx = size.w / 2, cy = size.h / 2) => {
    setView((current) => {
      const k = clamp(current.k * factor, MIN, MAX);
      const ratio = k / current.k;
      return { k, x: cx - (cx - current.x) * ratio, y: cy - (cy - current.y) * ratio };
    });
  }, [size]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      touched.current = true;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) > Math.abs(event.deltaX) * 2) {
        zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX - rect.left, event.clientY - rect.top);
      } else {
        setView((current) => ({ ...current, x: current.x - event.deltaX, y: current.y - event.deltaY }));
      }
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (event) => {
    if (event.target.closest("[data-canvas-ui]")) return;
    touched.current = true;
    frame.current.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const nodeElement = event.target.closest("[data-node]");
    const id = nodeElement?.getAttribute("data-node") || null;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { type: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), view };
    } else {
      gesture.current = { type: id ? "node" : "pan", id, sx: event.clientX, sy: event.clientY, view, origin: id ? { ...byId.get(id) } : null, moved: false };
    }
  };

  const onPointerMove = (event) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g) return;
    if (g.type === "pinch" && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const rect = frame.current.getBoundingClientRect();
      const cx = (a.x + b.x) / 2 - rect.left;
      const cy = (a.y + b.y) / 2 - rect.top;
      const k = clamp(g.view.k * (Math.hypot(a.x - b.x, a.y - b.y) / g.dist), MIN, MAX);
      const ratio = k / g.view.k;
      setView({ k, x: cx - (cx - g.view.x) * ratio, y: cy - (cy - g.view.y) * ratio });
      return;
    }
    const dx = event.clientX - g.sx;
    const dy = event.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    g.moved = true;
    if (g.type === "pan") setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    if (g.type === "node" && onMove) {
      setDragging(g.id);
      onMove(g.id, { x: g.origin.x + dx / view.k, y: g.origin.y + dy / view.k });
    } else if (g.type === "node") {
      setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    }
  };

  const onPointerUp = (event) => {
    pointers.current.delete(event.pointerId);
    const g = gesture.current;
    gesture.current = null;
    setDragging(null);
    if (!g || g.type === "pinch") return;
    if (!g.moved) onSelect?.(g.type === "node" ? g.id : null);
  };

  // What lights up when a card is hovered or selected: its neighbours, or for a tree everything
  // above and below it.
  const active = hovered || selectedId;
  const lit = useMemo(() => {
    if (!active || !byId.has(active)) return null;
    const ids = new Set([active]);
    const lines = new Set();
    if (trace === "lineage") {
      const walk = (start, forward) => {
        const queue = [start];
        while (queue.length) {
          const at = queue.pop();
          for (const edge of edges) {
            const [near, far] = forward ? [edge.from, edge.to] : [edge.to, edge.from];
            if (near === at && !lines.has(edge.id)) {
              lines.add(edge.id);
              ids.add(far);
              queue.push(far);
            }
          }
        }
      };
      walk(active, true);
      walk(active, false);
    } else {
      for (const edge of edges) {
        if (edge.from === active || edge.to === active) {
          lines.add(edge.id);
          ids.add(edge.from);
          ids.add(edge.to);
        }
      }
    }
    return { ids, lines };
  }, [active, edges, byId, trace]);

  const mini = useMemo(() => {
    const w = 168;
    const pad = 80;
    const box = { x: bounds.x - pad, y: bounds.y - pad, w: bounds.w + pad * 2, h: bounds.h + pad * 2 };
    const scale = w / box.w;
    return { w, h: Math.min(120, Math.max(60, box.h * scale)), box, scale: Math.min(scale, 120 / box.h) };
  }, [bounds]);

  const onMini = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const wx = mini.box.x + (event.clientX - rect.left) / mini.scale;
    const wy = mini.box.y + (event.clientY - rect.top) / mini.scale;
    setView((current) => ({ ...current, x: size.w / 2 - wx * current.k, y: size.h / 2 - wy * current.k }));
  };

  return (
    <div
      ref={frame}
      className={`dot-grid relative h-full w-full touch-none select-none overflow-hidden bg-background ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="absolute left-0 top-0 origin-top-left will-change-transform" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden="true">
          {edges.map((edge, index) => {
            const a = byId.get(edge.from);
            const b = byId.get(edge.to);
            if (!a || !b) return null;
            const { d, lx, ly } = edgePath(a, b, shape);
            const on = lit?.lines.has(edge.id);
            const faded = lit && !on;
            return (
              <g key={edge.id} opacity={faded ? 0.12 : 1} style={{ transition: "opacity 200ms" }}>
                <motion.path
                  d={d}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={on ? 2.4 : 1.5}
                  strokeLinecap="round"
                  strokeDasharray={!on && edge.dashed ? "2 6" : undefined}
                  className={on ? "edge-traced" : undefined}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: on ? 1 : 0.7 }}
                  transition={{ pathLength: { duration: 0.7, delay: 0.25 + Math.min(index, 30) * 0.02 }, opacity: { duration: 0.3 } }}
                />
                {edge.label && on ? (
                  <g transform={`translate(${lx},${ly})`}>
                    <rect x={-(edge.label.length * 3.4 + 8)} y={-10} width={edge.label.length * 6.8 + 16} height={20} rx={10} fill="hsl(var(--card))" stroke={edge.color} strokeWidth={1} />
                    <text textAnchor="middle" dy="3.5" fontSize="11" fontWeight="600" fill={edge.color}>{edge.label}</text>
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>
        {placed.map((node, index) => {
          const state = {
            selected: node.id === selectedId,
            hovered: node.id === hovered,
            lit: lit ? lit.ids.has(node.id) : true,
          };
          return (
            <motion.div
              key={node.id}
              data-node={node.id}
              className="absolute"
              style={{ left: node.x, top: node.y, width: node.w, height: node.h, zIndex: state.selected || state.hovered ? 3 : 1 }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: state.lit ? 1 : 0.28, scale: state.hovered && !dragging ? 1.03 : 1 }}
              transition={{ opacity: { duration: 0.25, delay: lit ? 0 : Math.min(index, 30) * 0.025 }, scale: { type: "spring", stiffness: 320, damping: 26 } }}
              onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(node.id)}
              onPointerLeave={() => setHovered(null)}
            >
              {renderNode(node, state)}
            </motion.div>
          );
        })}
      </div>

      <div data-canvas-ui className="absolute right-3 top-3 flex gap-2">
        {selectedId ? (
          <button type="button" className="pill shadow-sm" onClick={() => focusOn(selectedId)}><Crosshair className="h-4 w-4" aria-hidden="true" /> Focus</button>
        ) : null}
        <button type="button" className="pill shadow-sm" onClick={() => fit()}><Maximize2 className="h-4 w-4" aria-hidden="true" /> Fit all</button>
      </div>

      <div data-canvas-ui className="absolute bottom-3 left-3 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <button type="button" className="flex h-9 w-9 items-center justify-center hover:bg-muted" onClick={() => zoomAt(1.25)} aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
        <button type="button" className="flex h-9 w-9 items-center justify-center border-t border-border hover:bg-muted" onClick={() => zoomAt(0.8)} aria-label="Zoom out"><Minus className="h-4 w-4" /></button>
        {onReset ? (
          <button type="button" className="flex h-9 w-9 items-center justify-center border-t border-border hover:bg-muted" onClick={onReset} aria-label="Put the cards back where they were" title="Put the cards back"><RotateCcw className="h-4 w-4" /></button>
        ) : null}
      </div>

      {hint ? (
        <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-full border border-border bg-card/95 px-3.5 py-1.5 text-xs text-muted-foreground shadow-sm md:block">{hint}</div>
      ) : null}

      <svg
        data-canvas-ui
        className="absolute bottom-3 right-3 hidden cursor-pointer rounded-xl border border-border bg-card/95 shadow-sm sm:block"
        width={mini.w}
        height={mini.h}
        onPointerDown={onMini}
        aria-label="Overview of the whole map"
      >
        <g transform={`scale(${mini.scale}) translate(${-mini.box.x},${-mini.box.y})`}>
          {placed.map((node) => <rect key={node.id} x={node.x} y={node.y} width={node.w} height={node.h} rx={10} fill={node.color || "hsl(var(--muted-foreground))"} opacity={0.75} />)}
          <rect
            x={-view.x / view.k}
            y={-view.y / view.k}
            width={size.w / view.k}
            height={size.h / view.k}
            fill="hsl(var(--primary) / 0.08)"
            stroke="hsl(var(--primary))"
            strokeWidth={2 / mini.scale}
            rx={6 / mini.scale}
          />
        </g>
      </svg>
    </div>
  );
}
