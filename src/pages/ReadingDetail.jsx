import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { base44 } from "@/api/base44Client";
import SiteHeader from "@/components/SiteHeader";
import ConnectionMap from "@/components/map/ConnectionMap";
import NodePanel from "@/components/map/NodePanel";
import ReadingSummary from "@/components/reading/ReadingSummary";
import MediaFilter from "@/components/map/MediaFilter";
import TrailFilter from "@/components/map/TrailFilter";
import MediaGallery from "@/components/reading/MediaGallery";
import { DOMAIN_LABEL } from "@/lib/domains";
import { mediaCounts, mediaLabel, nodeMedia } from "@/lib/mediaTypes";
import { edgeTrail, trailCounts } from "@/lib/trails";

export default function ReadingDetail() {
  const { id } = useParams();
  const [reading, setReading] = useState(null);
  const [status, setStatus] = useState("loading");
  const [selectedId, setSelectedId] = useState(null);
  const [media, setMedia] = useState("all");
  const [trail, setTrail] = useState("all");
  const panelRef = useRef(null);

  useEffect(() => {
    if (selectedId && panelRef.current && window.innerWidth < 1024) {
      panelRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedId]);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    setSelectedId(null);
    setMedia("all");
    setTrail("all");
    base44.entities.Reading.get(id)
      .then((record) => {
        if (!alive) return;
        setReading(record);
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (status !== "missing") return undefined;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [status]);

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

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (status === "missing" || !reading) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-xl px-6 py-28 text-center">
          <h1 className="font-heading text-3xl">This reading is not in the archive</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            It may have been removed, or the link may be incomplete.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 label-xs text-primary hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteHeader
        right={
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-sm border border-border/70 px-3 py-2 label-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> New reading
          </Link>
        }
      />

      <main className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h1 className="font-heading text-3xl leading-tight sm:text-4xl">{reading.query}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="label-xs text-primary/70">
              {DOMAIN_LABEL[reading.domain] || "All media"}
            </span>
            <span className="label-xs text-muted-foreground/50">
              {media === "all"
                ? `${nodes.length} nodes · ${edges.length} links`
                : `${visibleNodes.length} of ${nodes.length} · ${mediaLabel(media)}`}
            </span>
            {reading.created_date ? (
              <span className="label-xs text-muted-foreground/40">
                {formatDistanceToNow(new Date(reading.created_date), { addSuffix: true })}
              </span>
            ) : null}
          </div>
        </div>

        {nodes.length ? (
          <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
            <div>
              <div className="mb-4 space-y-3">
                <MediaFilter
                  media={media}
                  counts={counts}
                  total={nodes.length}
                  onChange={setMedia}
                />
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
              <MediaGallery
                nodes={visibleNodes}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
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
                  onSelect={(id) => {
                    setMedia("all");
                    setSelectedId(id);
                  }}
                />
              )}
            </aside>
          </div>
        ) : (
          <p className="mt-8 text-sm text-muted-foreground">
            This reading was saved without a map. Decode the pattern again to rebuild it.
          </p>
        )}
      </main>
    </div>
  );
}