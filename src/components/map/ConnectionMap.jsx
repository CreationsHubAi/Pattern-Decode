import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import useMapLayout from "@/hooks/useMapLayout";
import MapEdge from "./MapEdge";
import MapNode from "./MapNode";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.8;

export default function ConnectionMap({ nodes, edges, selectedId, onSelect }) {
  const { positions, width, height } = useMapLayout(nodes, edges);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [pins, setPins] = useState({});
  const [hoveredId, setHoveredId] = useState(null);
  const svgRef = useRef(null);
  const gesture = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    setPins({});
    setView({ x: 0, y: 0, k: 1 });
  }, [nodes]);

  const { degree, neighbors } = useMemo(() => {
    const deg = {};
    const near = {};
    (nodes || []).forEach((node) => {
      deg[node.id] = 0;
      near[node.id] = new Set();
    });
    (edges || []).forEach((edge) => {
      if (deg[edge.source] !== undefined) deg[edge.source] += 1;
      if (deg[edge.target] !== undefined) deg[edge.target] += 1;
      if (near[edge.source]) near[edge.source].add(edge.target);
      if (near[edge.target]) near[edge.target].add(edge.source);
    });
    return { degree: deg, neighbors: near };
  }, [nodes, edges]);

  const activeId = hoveredId || selectedId || null;

  const focusSet = useMemo(() => {
    if (!activeId) return null;
    const set = new Set([activeId]);
    (neighbors[activeId] || []).forEach((id) => set.add(id));
    return set;
  }, [activeId, neighbors]);

  const placed = useMemo(
    () =>
      (nodes || []).map((node) => {
        const base = positions[node.id] || { x: width / 2, y: height / 2 };
        const pin = pins[node.id];
        return { ...node, x: pin ? pin.x : base.x, y: pin ? pin.y : base.y };
      }),
    [nodes, positions, pins, width, height]
  );

  const lookup = useMemo(() => {
    const map = {};
    placed.forEach((node) => {
      map[node.id] = node;
    });
    return map;
  }, [placed]);

  const mapPoint = useCallback((event) => {
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * width,
      y: ((event.clientY - rect.top) / rect.height) * height,
    };
  }, [width, height]);

  useEffect(() => {
    const element = svgRef.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width) * width;
      const py = ((event.clientY - rect.top) / rect.height) * height;
      setView((current) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.k * (event.deltaY < 0 ? 1.12 : 0.89)));
        const ratio = next / current.k;
        return {
          k: next,
          x: px - (px - current.x) * ratio,
          y: py - (py - current.y) * ratio,
        };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [width, height]);

  const zoomBy = (factor) => {
    setView((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.k * factor));
      const ratio = next / current.k;
      const cx = width / 2;
      const cy = height / 2;
      return { k: next, x: cx - (cx - current.x) * ratio, y: cy - (cy - current.y) * ratio };
    });
  };

  const startPan = (event) => {
    moved.current = false;
    gesture.current = { kind: "pan", startX: event.clientX, startY: event.clientY, viewX: view.x, viewY: view.y };
    svgRef.current?.setPointerCapture?.(event.pointerId);
  };

  const startNodeDrag = (id, event) => {
    event.stopPropagation();
    moved.current = true;
    const node = lookup[id];
    if (!node) return;
    const point = mapPoint(event);
    gesture.current = { kind: "node", id, dx: point.x - node.x, dy: point.y - node.y };
    svgRef.current?.setPointerCapture?.(event.pointerId);
  };

  const handleMove = (event) => {
    const current = gesture.current;
    if (!current) return;
    if (current.kind === "pan") {
      const rect = svgRef.current.getBoundingClientRect();
      const scale = width / rect.width;
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
      setView((v) => ({ ...v, x: current.viewX + dx * scale, y: current.viewY + dy * scale }));
      return;
    }
    const point = mapPoint(event);
    setPins((prev) => ({ ...prev, [current.id]: { x: point.x - current.dx, y: point.y - current.dy } }));
  };

  const endGesture = () => {
    gesture.current = null;
  };

  return (
    <div className="relative">
      <div className="map-field overflow-x-auto rounded-md border border-border/70 bg-background/50">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[660px] touch-none select-none"
          onPointerDown={startPan}
          onPointerMove={handleMove}
          onPointerUp={endGesture}
          onPointerCancel={endGesture}
          onClick={() => {
            if (!moved.current) onSelect(null);
          }}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {(edges || []).map((edge, index) => {
              const from = lookup[edge.source];
              const to = lookup[edge.target];
              if (!from || !to) return null;
              const active = Boolean(activeId) && (edge.source === activeId || edge.target === activeId);
              const dimmed = Boolean(focusSet) && !active;
              return (
                <MapEdge
                  key={`${edge.source}-${edge.target}-${index}`}
                  edge={edge}
                  from={from}
                  to={to}
                  active={active}
                  dimmed={dimmed}
                />
              );
            })}
            {placed.map((node) => (
              <MapNode
                key={node.id}
                node={node}
                x={node.x}
                y={node.y}
                radius={7 + Math.min(degree[node.id] || 0, 7) * 1.7}
                selected={node.id === selectedId}
                dimmed={Boolean(focusSet) && !focusSet.has(node.id)}
                onPointerDown={startNodeDrag}
                onSelect={onSelect}
                onHover={setHoveredId}
              />
            ))}
          </g>
        </svg>
      </div>

      <div className="absolute right-3 top-3 flex flex-col gap-1 rounded-md border border-border/70 bg-card/80 p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => zoomBy(1.25)}
          aria-label="Zoom in"
          className="rounded-sm p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(0.8)}
          aria-label="Zoom out"
          className="rounded-sm p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPins({});
            setView({ x: 0, y: 0, k: 1 });
          }}
          aria-label="Reset view"
          className="rounded-sm p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-4 label-xs text-muted-foreground/50">
        drag to pan · scroll to zoom · click a node
      </div>
    </div>
  );
}