import React, { useEffect, useMemo, useRef, useState } from "react";
import ConnectionMap from "@/components/map/ConnectionMap";
import NodePanel from "@/components/map/NodePanel";
import MediaFilter from "@/components/map/MediaFilter";
import TrailFilter from "@/components/map/TrailFilter";
import MediaGallery from "@/components/reading/MediaGallery";
import ReadingSummary from "@/components/reading/ReadingSummary";
import { mediaCounts, nodeMedia } from "@/lib/mediaTypes";
import { edgeTrail, trailCounts } from "@/lib/trails";

// The map, its filters, the gallery and the evidence rail. Shared by the owner's reading page and
// the public share page, so both read the same way. onMediaChange reports the medium in view.
export default function ReadingBody({ reading, showVerdictInRail = true, onMediaChange }) {
  const [selectedId, setSelectedId] = useState(null);
  const [media, setMedia] = useState("all");
  const [trail, setTrail] = useState("all");
  const panelRef = useRef(null);

  useEffect(() => {
    setSelectedId(null);
    setMedia("all");
    setTrail("all");
  }, [reading]);

  useEffect(() => {
    onMediaChange?.(media);
  }, [media, onMediaChange]);

  useEffect(() => {
    if (selectedId && panelRef.current && window.innerWidth < 1024) {
      panelRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedId]);

  const nodes = useMemo(() => reading?.nodes || [], [reading]);
  const edges = useMemo(() => reading?.edges || [], [reading]);
  const counts = useMemo(() => mediaCounts(nodes), [nodes]);
  const visibleNodes = useMemo(
    () => (media === "all" ? nodes : nodes.filter((node) => nodeMedia(node) === media)),
    [nodes, media]
  );
  const mediaEdges = useMemo(() => {
    const ids = new Set(visibleNodes.map((node) => node.id));
    return edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target));
  }, [edges, visibleNodes]);
  const trailTally = useMemo(() => trailCounts(mediaEdges), [mediaEdges]);
  const visibleEdges = useMemo(
    () => (trail === "all" ? mediaEdges : mediaEdges.filter((edge) => edgeTrail(edge) === trail)),
    [mediaEdges, trail]
  );
  const selectedNode = useMemo(
    () => visibleNodes.find((node) => node.id === selectedId) || null,
    [visibleNodes, selectedId]
  );

  useEffect(() => {
    if (selectedId && !visibleNodes.some((node) => node.id === selectedId)) setSelectedId(null);
  }, [visibleNodes, selectedId]);

  if (!nodes.length) {
    return (
      <p className="mt-8 text-sm text-muted-foreground">
        This reading was saved without a map. Decode the pattern again to rebuild it.
      </p>
    );
  }

  return (
    <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
      {/* min-w-0: the map keeps a 660px minimum inside its own scroll box; without this the
          grid column grows to fit it and the whole page scrolls sideways on phones. */}
      <div className="min-w-0">
        <div className="mb-4 space-y-3">
          <MediaFilter media={media} counts={counts} total={nodes.length} onChange={setMedia} />
          <TrailFilter
            trail={trail}
            counts={trailTally}
            total={mediaEdges.length}
            onChange={setTrail}
          />
        </div>
        <ConnectionMap
          nodes={visibleNodes}
          edges={visibleEdges}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <MediaGallery nodes={visibleNodes} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
      <aside
        ref={panelRef}
        className="scroll-mt-24 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1"
      >
        {selectedNode ? (
          <NodePanel
            node={selectedNode}
            nodes={visibleNodes}
            edges={visibleEdges}
            onSelect={setSelectedId}
            onClose={() => setSelectedId(null)}
          />
        ) : (
          <ReadingSummary
            reading={reading}
            nodes={nodes}
            edges={edges}
            showVerdict={showVerdictInRail}
            onSelect={(id) => {
              setMedia("all");
              setSelectedId(id);
            }}
          />
        )}
      </aside>
    </div>
  );
}
