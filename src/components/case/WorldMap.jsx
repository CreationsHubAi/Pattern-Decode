import React, { useEffect, useMemo, useState } from "react";
import { CircleMarker, GeoJSON, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { feature } from "topojson-client";
import landShapes from "world-atlas/land-110m.json";
import "leaflet/dist/leaflet.css";
import GradeBadge from "./GradeBadge";
import { gradeColor } from "@/lib/grades";

const TILES = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
// Coastlines drawn from a bundled file, so the map still reads as a map if the tiles cannot load.
const LAND = feature(landShapes, landShapes.objects.land);
const LAND_STYLE = { color: "hsl(var(--border))", weight: 1, fillColor: "hsl(var(--muted-foreground))", fillOpacity: 0.12 };
const DASH = { verified: undefined, debated: "8 6", speculation: "2 7" };

function FitToPlaces({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 6);
    else map.fitBounds(points, { padding: [48, 48], maxZoom: 9 });
  }, [map, points]);
  return null;
}

// Every place in the case on one world map. Lines join places only where a document records
// something moving between them, and are drawn by grade like the links in the web.
export default function WorldMap({ record }) {
  const places = useMemo(() => record.places || [], [record]);
  const routes = record.routes || [];
  const claims = record.claims || [];
  const videos = record.videos || [];
  const [selectedId, setSelectedId] = useState(null);
  const points = useMemo(() => places.map((place) => [place.lat, place.lng]), [places]);
  const byId = (id) => places.find((place) => place.id === id);
  const selected = byId(selectedId) || null;

  useEffect(() => setSelectedId(null), [record]);

  if (!places.length) {
    return <p className="text-sm text-muted-foreground">The documents did not tie this case to a specific location.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="relative isolate z-0 h-[420px] overflow-hidden rounded-md border border-border/70 bg-card sm:h-[560px]">
        <MapContainer
          center={points[0]}
          zoom={3}
          minZoom={2}
          worldCopyJump
          scrollWheelZoom={false}
          className="h-full w-full"
          style={{ background: "hsl(var(--card))" }}
        >
          <GeoJSON data={LAND} style={LAND_STYLE} interactive={false} />
          <TileLayer attribution={CREDIT} url={TILES} />
          <FitToPlaces points={points} />
          {routes.map((route, index) => {
            const from = byId(route.from);
            const to = byId(route.to);
            if (!from || !to) return null;
            return (
              <Polyline
                key={index}
                positions={[[from.lat, from.lng], [to.lat, to.lng]]}
                pathOptions={{ color: gradeColor(route.grade), weight: 2, opacity: 0.85, dashArray: DASH[route.grade] }}
              >
                <Tooltip sticky>{route.label}</Tooltip>
              </Polyline>
            );
          })}
          {places.map((place) => {
            const active = place.id === selectedId;
            return (
              <CircleMarker
                key={place.id}
                center={[place.lat, place.lng]}
                radius={active ? 10 : 7}
                eventHandlers={{ click: () => setSelectedId(place.id) }}
                pathOptions={{
                  color: "hsl(var(--primary))",
                  weight: active ? 3 : 2,
                  fillColor: "hsl(var(--primary))",
                  fillOpacity: active ? 0.9 : 0.45,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>{place.name}</Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <aside className="min-w-0">
        {selected ? (
          <div className="rounded-md border border-border/60 bg-card/40 p-5">
            <div className="label-xs text-primary/80">{selected.date || "Place"}</div>
            <h3 className="mt-1.5 font-heading text-2xl leading-tight">{selected.name}</h3>
            {selected.what_happened ? (
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">{selected.what_happened}</p>
            ) : null}
            <ul className="mt-4 space-y-3">
              {claims
                .filter((claim) => (selected.claims || []).includes(claim.id))
                .map((claim) => (
                  <li key={claim.id} className="flex items-start justify-between gap-3 border-t border-border/50 pt-3">
                    <span className="text-[13.5px] leading-snug">{claim.text}</span>
                    <GradeBadge grade={claim.grade} />
                  </li>
                ))}
              {routes
                .filter((route) => route.from === selected.id || route.to === selected.id)
                .map((route, index) => (
                  <li key={`r${index}`} className="flex items-start justify-between gap-3 border-t border-border/50 pt-3">
                    <span className="text-[13.5px] leading-snug">
                      {byId(route.from)?.name} → {byId(route.to)?.name}
                      <span className="block text-muted-foreground">{route.label}</span>
                    </span>
                    <GradeBadge grade={route.grade} />
                  </li>
                ))}
            </ul>
            {videos.some((video) => video.place === selected.id) ? (
              <p className="mt-4 label-xs text-muted-foreground/60">
                {videos.filter((video) => video.place === selected.id).length} piece(s) of footage filmed here: see Footage
              </p>
            ) : null}
          </div>
        ) : (
          <ol className="divide-y divide-border/50 rounded-md border border-border/60">
            {places.map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(place.id)}
                  className="block w-full px-4 py-3 text-left transition-colors hover:bg-card/60"
                >
                  <span className="block text-[14px] leading-snug">{place.name}</span>
                  <span className="mt-0.5 block label-xs text-muted-foreground/55">
                    {[place.date, `${(place.claims || []).length} claims`].filter(Boolean).join(" · ")}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {selected ? (
          <button type="button" onClick={() => setSelectedId(null)} className="mt-3 label-xs text-primary hover:opacity-80">
            All places
          </button>
        ) : null}
      </aside>
    </div>
  );
}
