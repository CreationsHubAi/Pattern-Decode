import React, { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Globe2 } from "lucide-react";
import { Empty, Tone } from "@/components/Bits";

const CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
const tiles = (dark) => `https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "rastertiles/voyager"}/{z}/{x}/{y}{r}.png`;

function Fit({ points, focus }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo(focus, Math.max(map.getZoom(), 6), { duration: 0.8 });
    else if (points.length === 1) map.setView(points[0], 6);
    else if (points.length) map.fitBounds(points, { padding: [56, 56], maxZoom: 9 });
  }, [map, points, focus]);
  return null;
}

// Every place in the topic on one map. Lines join places only where a source records something
// moving between them: solid when it is on the record, dotted when it is a lead.
export default function WorldMap({ topic, selected, onSelect }) {
  const places = useMemo(() => topic.places || [], [topic]);
  const routes = topic.routes || [];
  const points = useMemo(() => places.map((place) => [place.lat, place.lng]), [places]);
  const dark = document.documentElement.classList.contains("dark");
  const active = selected?.type === "place" ? places.find((place) => place.id === selected.id) : null;
  const focus = useMemo(() => (active ? [active.lat, active.lng] : null), [active]);
  const at = (id) => places.find((place) => place.id === id);

  if (!places.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Empty icon={Globe2} title="No places yet">The sources found so far do not tie this topic to a specific location.</Empty>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="relative isolate z-0 min-h-[360px] flex-1">
        <MapContainer center={points[0]} zoom={3} minZoom={2} worldCopyJump className="h-full w-full">
          <TileLayer attribution={CREDIT} url={tiles(dark)} />
          <Fit points={points} focus={focus} />
          {routes.map((route, index) => {
            const from = at(route.from);
            const to = at(route.to);
            if (!from || !to) return null;
            const on = route.standing === "established";
            return (
              <Polyline key={index} positions={[[from.lat, from.lng], [to.lat, to.lng]]} pathOptions={{ color: on ? "hsl(142 68% 35%)" : "hsl(262 60% 55%)", weight: 2.5, opacity: 0.9, dashArray: on ? undefined : "3 8" }}>
                <Tooltip sticky>{route.label}</Tooltip>
              </Polyline>
            );
          })}
          {places.map((place) => {
            const on = place.id === active?.id;
            return (
              <CircleMarker
                key={place.id}
                center={[place.lat, place.lng]}
                radius={on ? 11 : 8}
                eventHandlers={{ click: () => onSelect({ type: "place", id: place.id }) }}
                pathOptions={{ color: "#fff", weight: 2.5, fillColor: "hsl(214 82% 51%)", fillOpacity: on ? 1 : 0.85 }}
              >
                <Tooltip direction="top" offset={[0, -8]}>{place.name}</Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
      <aside className="max-h-[40vh] w-full shrink-0 overflow-y-auto border-t border-border bg-card p-4 lg:max-h-none lg:w-[340px] lg:border-l lg:border-t-0">
        <h2 className="flex items-center gap-2 text-base font-semibold"><Globe2 className="h-5 w-5 text-primary" aria-hidden="true" /> Places ({places.length})</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">A line between two places is not proof of coordination. It shows only what a source records.</p>
        <ul className="mt-3 space-y-2">
          {places.map((place) => (
            <li key={place.id}>
              <button type="button" onClick={() => onSelect({ type: "place", id: place.id })} className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 ${place.id === active?.id ? "border-primary bg-secondary" : "border-border"}`}>
                <span className="block text-[13.5px] font-medium leading-snug">{place.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{[place.date, `${(place.claims || []).length} claims`].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
        {routes.length ? (
          <>
            <h3 className="eyebrow mb-2 mt-5">Recorded links ({routes.length})</h3>
            <ul className="space-y-2">
              {routes.map((route, index) => (
                <li key={index} className="rounded-xl border border-border px-3.5 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[13px] font-medium leading-snug">{at(route.from)?.name} → {at(route.to)?.name}</span>
                    <Tone tone={route.standing === "established" ? "established" : "lead"}>{route.standing === "established" ? "On record" : "Lead"}</Tone>
                  </div>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{route.label}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </aside>
    </div>
  );
}
