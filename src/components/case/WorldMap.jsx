import React, { useEffect, useMemo, useState } from "react";
import { CircleMarker, GeoJSON, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { feature } from "topojson-client";
import landShapes from "world-atlas/land-110m.json";
import "leaflet/dist/leaflet.css";
import { ArrowLeft } from "lucide-react";
import GradeBadge from "./GradeBadge";
import { GRADE_ORDER, gradeColor, gradeMeta } from "@/lib/grades";

const TILES = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
const CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
// Coastlines drawn from a bundled file, so the map still reads as a map if the tiles cannot load.
const LAND = feature(landShapes, landShapes.objects.land);
const LAND_STYLE = { color: "hsl(var(--border))", weight: 1, fillColor: "hsl(var(--muted-foreground))", fillOpacity: 0.18 };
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
    return <p className="panel p-5 text-muted-foreground">The documents did not tie this case to a specific location.</p>;
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="relative isolate z-0 h-[420px] overflow-hidden rounded-md border border-border bg-card sm:h-[580px]">
        <MapContainer
          center={points[0]}
          zoom={3}
          minZoom={2}
          worldCopyJump
          scrollWheelZoom={false}
          className="h-full w-full"
          style={{ background: "hsl(var(--background))" }}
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
                pathOptions={{ color: gradeColor(route.grade), weight: 3, opacity: 1, dashArray: DASH[route.grade] }}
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
                radius={active ? 11 : 8}
                eventHandlers={{ click: () => setSelectedId(place.id) }}
                pathOptions={{
                  color: "hsl(var(--primary))",
                  weight: 2,
                  fillColor: active ? "hsl(var(--sticker))" : "hsl(var(--primary))",
                  fillOpacity: 1,
                }}
              >
                <Tooltip permanent direction="top" offset={[0, -8]}>{place.name}</Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
      {routes.length ? (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-muted-foreground lg:col-start-1">
          <span>Lines between places:</span>
          {GRADE_ORDER.map((grade) => (
            <span key={grade} className="inline-flex items-center gap-1.5">
              <svg width="28" height="6" aria-hidden="true"><line x1="0" y1="3" x2="28" y2="3" stroke={gradeColor(grade)} strokeWidth="3" strokeDasharray={DASH[grade]} /></svg>
              {gradeMeta(grade).label}
            </span>
          ))}
        </p>
      ) : null}

      <aside className="panel min-w-0 overflow-hidden lg:col-start-2 lg:row-start-1">
        {selected ? (
          <div className="p-4 sm:p-5">
            <button type="button" onClick={() => setSelectedId(null)} className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-link">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All places
            </button>
            <h2 className="mt-3 text-[22px] font-bold leading-tight">{selected.name}</h2>
            {selected.date ? <p className="text-[13.5px] text-muted-foreground">{selected.date}</p> : null}
            {selected.what_happened ? <p className="mt-2 text-[14.5px] text-muted-foreground">{selected.what_happened}</p> : null}
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {claims
                .filter((claim) => (selected.claims || []).includes(claim.id))
                .map((claim) => (
                  <li key={claim.id} className="flex items-start justify-between gap-3 py-3 text-[14.5px]">
                    <span>{claim.text}</span>
                    <GradeBadge grade={claim.grade} />
                  </li>
                ))}
              {routes
                .filter((route) => route.from === selected.id || route.to === selected.id)
                .map((route, index) => (
                  <li key={`r${index}`} className="flex items-start justify-between gap-3 py-3 text-[14.5px]">
                    <span>
                      <b className="font-medium">{byId(route.from)?.name} to {byId(route.to)?.name}</b>
                      <span className="block text-muted-foreground">{route.label}</span>
                    </span>
                    <GradeBadge grade={route.grade} />
                  </li>
                ))}
            </ul>
            {videos.some((video) => video.place === selected.id) ? (
              <p className="mt-3 text-[13.5px] text-muted-foreground">
                Footage in this case was filmed here: see the Footage section.
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <h2 className="border-b border-border bg-secondary px-4 py-3 text-lg font-bold sm:px-5">Places in this case</h2>
            <ol className="divide-y divide-border">
              {places.map((place) => (
                <li key={place.id}>
                  <button type="button" onClick={() => setSelectedId(place.id)} className="block w-full px-4 py-3 text-left transition-colors hover:bg-secondary sm:px-5">
                    <span className="block font-medium leading-snug">{place.name}</span>
                    <span className="block text-[13.5px] text-muted-foreground">
                      {[place.date, `${(place.claims || []).length} ${(place.claims || []).length === 1 ? "claim" : "claims"}`].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  );
}
