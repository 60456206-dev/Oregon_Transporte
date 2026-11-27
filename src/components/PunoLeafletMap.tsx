"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { ExternalLink, LocateFixed } from "lucide-react";
import { PUNO_EDGES, PUNO_MAP_CENTER, PUNO_NODES } from "@/data/punoNetwork";
import { getLosColor, getRouteClassShort } from "@/lib/formatters";
import {
  buildPathGeometry,
  findEdgeBetween,
  getEdgeGeometryDirected,
} from "@/lib/routingEngine";
import { SimulationOutput } from "@/types/traffic";

interface PunoLeafletMapProps {
  simulation: SimulationOutput;
  selectedRouteId: string | null;
  selectedEdgeId: string | null;
  onSelectRoute: (routeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  isPlaying: boolean;
  simSpeed: number;
  showOriginalOverlay: boolean;
}

type BasemapStyle = "dark" | "streets" | "satellite";

const BASEMAPS: Record<
  BasemapStyle,
  { label: string; url: string; attribution: string; subdomains?: string }
> = {
  dark: {
    label: "Oscuro",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    subdomains: "abcd",
  },
  streets: {
    label: "Mapa Vial",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    subdomains: "abcd",
  },
  satellite: {
    label: "Satélite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri &mdash; Imagery",
  },
};

function getPolylineMidpoint(pts: [number, number][]): [number, number] {
  if (pts.length === 0) return PUNO_MAP_CENTER;
  if (pts.length === 1) return pts[0];
  let total = 0;
  const lens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    lens.push(d);
    total += d;
  }
  const half = total / 2;
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] >= half && lens[i] > 0) {
      const t = (half - acc) / lens[i];
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t,
      ];
    }
    acc += lens[i];
  }
  return pts[Math.floor(pts.length / 2)];
}

export default function PunoLeafletMap({
  simulation,
  selectedRouteId,
  selectedEdgeId,
  onSelectRoute,
  onSelectEdge,
  isPlaying,
  simSpeed,
  showOriginalOverlay,
}: PunoLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const staticLayerRef = useRef<L.LayerGroup | null>(null);
  const vehicleLayerRef = useRef<L.LayerGroup | null>(null);
  const progressRef = useRef<Map<string, number>>(new Map());
  const [basemap, setBasemap] = useState<BasemapStyle>("dark");

  const selectedRoute = useMemo(
    () =>
      simulation.routeResults.find((r) => r.routeId === selectedRouteId) ?? null,
    [simulation.routeResults, selectedRouteId]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: PUNO_MAP_CENTER,
      zoom: 14,
      minZoom: 12,
      maxZoom: 18,
      zoomControl: true,
    });

    const initial = BASEMAPS.dark;
    tileLayerRef.current = L.tileLayer(initial.url, {
      attribution: initial.attribution,
      subdomains: initial.subdomains ?? "abc",
      maxZoom: 19,
    }).addTo(map);

    staticLayerRef.current = L.layerGroup().addTo(map);
    vehicleLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      staticLayerRef.current = null;
      vehicleLayerRef.current = null;
    };
  }, []);

  // Swap basemap tiles cleanly when user toggles Oscuro / Mapa Vial / Satélite
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const spec = BASEMAPS[basemap];
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      subdomains: spec.subdomains ?? "abc",
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Draw real street-following road network, congestion colors, selected route overlay & nodes
  useEffect(() => {
    const layer = staticLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const mandatorySet = new Set(selectedRoute?.mandatoryStops ?? []);
    const isLightBasemap = basemap === "streets";

    // 1. Real street road edges following exact OSM geometry
    for (const edge of PUNO_EDGES) {
      if (!edge.geometry || edge.geometry.length < 2) continue;

      const st = simulation.edgeStates[edge.id];
      const color = st?.isClosed ? "#bd4f57" : getLosColor(st?.los ?? "A");
      const isSelected = selectedEdgeId === edge.id;
      const weight =
        edge.hierarchy === "arterial_periferica"
          ? 5.5
          : edge.hierarchy === "corredor_estructurador"
            ? 4.6
            : edge.hierarchy === "via_colectora"
              ? 3.6
              : 2.8;

      const dimmed = Boolean(selectedRouteId) && !isSelected;

      // Subtle casing for contrast on both dark, street, and satellite basemaps
      L.polyline(edge.geometry, {
        color: isLightBasemap ? "#ffffff" : "#050507",
        weight: (isSelected ? weight + 3 : weight) + 2.4,
        opacity: dimmed ? 0.25 : 0.72,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(layer);

      const line = L.polyline(edge.geometry, {
        color,
        weight: isSelected ? weight + 2.8 : weight,
        opacity: dimmed ? 0.32 : 0.92,
        dashArray: st?.isClosed ? "7 7" : undefined,
        lineCap: "round",
        lineJoin: "round",
      });

      const realStreetsLabel =
        edge.osmStreets && edge.osmStreets.length > 0
          ? `<div style="color:#a1a1aa;font-size:10px;margin-top:2px">${edge.osmStreets.slice(0, 3).join(" → ")}</div>`
          : "";

      line.bindTooltip(
        `<div style="font-size:11px;line-height:1.35">
          <strong>${edge.streetName}</strong><br/>
          LOS ${st?.los ?? "A"} · Sat. ${Math.round((st?.saturationRatio ?? 0) * 100)}% · ${st?.currentSpeedKmh ?? 30} km/h · ${edge.distanceKm} km
          ${realStreetsLabel}
        </div>`,
        { sticky: true, direction: "top" }
      );

      line.on("click", () => {
        onSelectEdge(edge.id === selectedEdgeId ? null : edge.id);
      });
      line.addTo(layer);

      // Closed-road marker at exact curve midpoint
      if (st?.isClosed) {
        const mid = getPolylineMidpoint(edge.geometry);
        L.circleMarker(mid, {
          radius: 7,
          color: "#c4545c",
          weight: 2,
          fillColor: "#2c1518",
          fillOpacity: 0.95,
          interactive: false,
        }).addTo(layer);
      }
    }

    // 2. Selected route before/after comparison following REAL streets
    if (selectedRoute) {
      if (showOriginalOverlay && selectedRoute.wasRedirected) {
        const origCoords = buildPathGeometry(selectedRoute.originalPath);
        if (origCoords.length >= 2) {
          L.polyline(origCoords, {
            color: "#09090b",
            weight: 6.5,
            opacity: 0.55,
            lineCap: "round",
            lineJoin: "round",
            interactive: false,
          }).addTo(layer);

          L.polyline(origCoords, {
            color: "#e05a64",
            weight: 4,
            opacity: 0.9,
            dashArray: "8 7",
            lineCap: "round",
            lineJoin: "round",
            interactive: false,
          }).addTo(layer);
        }
      }

      const activeCoords = buildPathGeometry(selectedRoute.activePath);
      if (activeCoords.length >= 2) {
        // Outer dark casing
        L.polyline(activeCoords, {
          color: "#09090b",
          weight: 9.5,
          opacity: 0.85,
          lineCap: "round",
          lineJoin: "round",
          interactive: false,
        }).addTo(layer);

        // Main steel-blue active route stroke
        L.polyline(activeCoords, {
          color: selectedRoute.wasRedirected ? "#6da7df" : selectedRoute.color,
          weight: 5.5,
          opacity: 0.98,
          lineCap: "round",
          lineJoin: "round",
          interactive: false,
        }).addTo(layer);

        // Subtle ivory flow dashes
        L.polyline(activeCoords, {
          color: "#f4f4f5",
          weight: 1.8,
          opacity: 0.9,
          dashArray: "5 14",
          className: "animated-route-flow",
          lineCap: "round",
          lineJoin: "round",
          interactive: false,
        }).addTo(layer);
      }
    }

    // 3. Real Puno Intersections & Mandatory Stops
    for (const node of PUNO_NODES) {
      const isMandatory = mandatorySet.has(node.id);
      const isEndpoint =
        selectedRoute &&
        (selectedRoute.originNodeId === node.id ||
          selectedRoute.destinationNodeId === node.id);

      if (isEndpoint || isMandatory) {
        L.circleMarker([node.lat, node.lng], {
          radius: isEndpoint ? 11 : 10,
          color: isEndpoint ? "#f4f4f5" : "#c89452",
          weight: 1.5,
          fillColor: isEndpoint ? "#f4f4f5" : "#c89452",
          fillOpacity: 0.16,
          interactive: false,
        }).addTo(layer);
      }

      const marker = L.circleMarker([node.lat, node.lng], {
        radius: isEndpoint ? 6.5 : isMandatory ? 5.8 : node.isMajorStop ? 4 : 2.6,
        color: "#0a0a0b",
        weight: 1.6,
        fillColor: isEndpoint
          ? "#f4f4f5"
          : isMandatory
            ? "#d9a259"
            : node.isMajorStop
              ? "#e4e4e7"
              : "#71717a",
        fillOpacity: 0.96,
      });

      const roleTag =
        selectedRoute?.originNodeId === node.id
          ? " · Origen"
          : selectedRoute?.destinationNodeId === node.id
            ? " · Destino"
            : isMandatory
              ? " · Parada obligatoria"
              : "";

      marker.bindTooltip(`<strong>${node.name}</strong>${roleTag}`, {
        direction: "top",
      });
      marker.addTo(layer);
    }
  }, [
    simulation.edgeStates,
    selectedRoute,
    selectedRouteId,
    selectedEdgeId,
    showOriginalOverlay,
    onSelectEdge,
    basemap,
  ]);

  // Animate combis smoothly along EVERY real street curve vertex of edge.geometry
  useEffect(() => {
    const vLayer = vehicleLayerRef.current;
    if (!vLayer) return;

    const tracks = simulation.routeResults.map((route) => {
      const segments: {
        lat1: number;
        lng1: number;
        lat2: number;
        lng2: number;
        len: number;
        speedKmh: number;
      }[] = [];
      let totalLen = 0;

      for (let i = 0; i < route.activePath.length - 1; i++) {
        const fromId = route.activePath[i];
        const toId = route.activePath[i + 1];
        const edge = findEdgeBetween(fromId, toId);
        const st = edge ? simulation.edgeStates[edge.id] : undefined;
        const speedKmh = st?.currentSpeedKmh ?? 24;
        const geom = getEdgeGeometryDirected(fromId, toId);

        for (let k = 0; k < geom.length - 1; k++) {
          const [lat1, lng1] = geom[k];
          const [lat2, lng2] = geom[k + 1];
          const len = Math.hypot(lat2 - lat1, lng2 - lng1);
          if (len <= 0) continue;
          totalLen += len;
          segments.push({ lat1, lng1, lat2, lng2, len, speedKmh });
        }
      }

      const count = Math.min(
        4,
        Math.max(2, Math.round(route.fleetUnitsPerHour / 24))
      );
      return { route, segments, totalLen: Math.max(0.0001, totalLen), count };
    });

    const markers = new Map<string, L.CircleMarker>();
    vLayer.clearLayers();

    for (const track of tracks) {
      const isSelected = selectedRouteId === track.route.routeId;
      const dimmed = Boolean(selectedRouteId) && !isSelected;

      for (let i = 0; i < track.count; i++) {
        const vid = `${track.route.routeId}-l${i}`;
        const firstSeg = track.segments[0];
        if (!firstSeg) continue;
        const m = L.circleMarker([firstSeg.lat1, firstSeg.lng1], {
          radius: isSelected ? 6.5 : 4.8,
          color: "#09090b",
          weight: isSelected ? 2 : 1.5,
          fillColor:
            track.route.wasRedirected && simulation.config.algorithmEnabled
              ? "#fafafa"
              : track.route.color,
          fillOpacity: dimmed ? 0.22 : 0.98,
        });
        m.bindTooltip(
          `<strong>${track.route.rtuCode}</strong> · ${track.route.companyName}<br/>${track.route.strategyLabel}`,
          { direction: "top" }
        );
        m.on("click", () => {
          onSelectRoute(
            track.route.routeId === selectedRouteId ? null : track.route.routeId
          );
        });
        m.addTo(vLayer);
        markers.set(vid, m);
      }
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dtSec = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      for (const track of tracks) {
        if (track.segments.length === 0) continue;
        for (let i = 0; i < track.count; i++) {
          const vid = `${track.route.routeId}-l${i}`;
          const prev =
            (progressRef.current.get(vid) ?? (track.totalLen / track.count) * i) %
            track.totalLen;

          let acc = 0;
          let activeSeg = track.segments[0];
          let localOffset = 0;
          for (const seg of track.segments) {
            if (
              prev <= acc + seg.len ||
              seg === track.segments[track.segments.length - 1]
            ) {
              activeSeg = seg;
              localOffset = Math.max(0, prev - acc);
              break;
            }
            acc += seg.len;
          }
          if (!activeSeg) continue;

          const degPerSec =
            Math.max(0.00045, activeSeg.speedKmh * 0.000095) * simSpeed;
          const nextDist = isPlaying
            ? (prev + degPerSec * dtSec) % track.totalLen
            : prev;
          progressRef.current.set(vid, nextDist);

          const t =
            activeSeg.len > 0 ? Math.min(1, localOffset / activeSeg.len) : 0;
          const lat = activeSeg.lat1 + (activeSeg.lat2 - activeSeg.lat1) * t;
          const lng = activeSeg.lng1 + (activeSeg.lng2 - activeSeg.lng1) * t;
          markers.get(vid)?.setLatLng([lat, lng]);
        }
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(step);
      }
    };

    step(performance.now());
    if (isPlaying) {
      rafId = requestAnimationFrame(step);
    }

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [
    simulation.routeResults,
    simulation.edgeStates,
    simulation.config.algorithmEnabled,
    selectedRouteId,
    isPlaying,
    simSpeed,
    onSelectRoute,
  ]);

  const handleFitView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (selectedRoute) {
      const coords = buildPathGeometry(selectedRoute.activePath);
      if (coords.length >= 2) {
        map.fitBounds(L.latLngBounds(coords), { padding: [56, 56], maxZoom: 16 });
        return;
      }
    }
    map.setView(PUNO_MAP_CENTER, 14);
  };

  return (
    <div
      className={`relative h-full w-full ${
        basemap === "dark" ? "puno-leaflet-dark" : "puno-leaflet-vivid"
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Bottom-Left Basemap Style Switcher & Fit Control */}
      <div className="absolute bottom-4 left-4 z-[450] flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#141417]/92 p-1 shadow-xl backdrop-blur-xl">
        {(Object.keys(BASEMAPS) as BasemapStyle[]).map((style) => (
          <button
            key={style}
            type="button"
            onClick={() => setBasemap(style)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              basemap === style
                ? "bg-[#f4f4f5] text-[#09090b]"
                : "text-zinc-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {BASEMAPS[style].label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleFitView}
          className="ml-0.5 flex items-center gap-1 rounded-full border-l border-white/[0.1] pl-2.5 pr-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          title={selectedRoute ? "Enfocar ruta seleccionada" : "Centrar en Puno"}
        >
          <LocateFixed className="h-3 w-3" />
          <span className="hidden sm:inline">
            {selectedRoute ? "Enfocar ruta" : "Centrar"}
          </span>
        </button>
      </div>

      {/* Bottom-Right Subtle Legend */}
      <div className="pointer-events-none absolute right-4 bottom-7 z-[450] hidden flex-wrap items-center gap-3.5 rounded-full border border-white/[0.1] bg-[#141417]/90 px-4 py-2 text-[11px] text-zinc-300 shadow-xl backdrop-blur-xl sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4d8f6e]" /> Fluido (A–B)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#c2924e]" /> Alerta (C–D)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#bd4f57]" /> Crítico / Cierre
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#6da7df]" /> Ruta real activa
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[#e05a64]" /> Original
        </span>
      </div>

      {/* Top-Right Selected Route Floating HUD with Google Maps Verification */}
      {selectedRoute && (
        <div className="absolute top-4 right-4 z-[450] max-w-sm rounded-2xl border border-white/[0.12] bg-[#141417]/94 px-4 py-3 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-white/[0.1] px-2 py-0.5 font-mono text-xs font-semibold text-zinc-100">
                {selectedRoute.rtuCode}
              </span>
              <span className="text-xs font-medium text-zinc-300">
                {getRouteClassShort(selectedRoute.routeClass)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectRoute(null)}
              className="text-xs text-zinc-400 transition-colors hover:text-zinc-100"
            >
              Ver todas
            </button>
          </div>

          <p className="mt-1.5 text-[11px] leading-snug text-zinc-200">
            {selectedRoute.strategyLabel}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-[#e3868d]">
              Antes: {selectedRoute.originalTimeMin} min
            </span>
            <span className="text-zinc-100">
              Ahora: {selectedRoute.activeTimeMin} min ({selectedRoute.activeDistanceKm} km)
            </span>
            {selectedRoute.timeSavedMin > 0 && (
              <span className="font-semibold text-[#8cc4a6]">
                -{selectedRoute.timeSavedMin} min
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
            <span className="truncate text-[10px] text-zinc-400">
              Trazado real OSM · Sin Jr. Lima peatonal
            </span>
            <a
              href={selectedRoute.googleMapsActiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1 rounded-md border border-white/[0.12] bg-white/[0.06] px-2 py-1 text-[10px] font-medium text-zinc-100 transition-colors hover:bg-white/[0.14]"
            >
              Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
