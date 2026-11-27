"use client";

import React, { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { PUNO_EDGES, PUNO_MAP_CENTER, PUNO_NODES } from "@/data/punoNetwork";
import { getLosColor } from "@/lib/formatters";
import { findEdgeBetween } from "@/lib/routingEngine";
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

const NODE_BY_ID = new Map(PUNO_NODES.map((n) => [n.id, n]));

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
  const staticLayerRef = useRef<L.LayerGroup | null>(null);
  const vehicleLayerRef = useRef<L.LayerGroup | null>(null);
  const progressRef = useRef<Map<string, number>>(new Map());

  const selectedRoute = useMemo(
    () => simulation.routeResults.find((r) => r.routeId === selectedRouteId) ?? null,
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

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    staticLayerRef.current = L.layerGroup().addTo(map);
    vehicleLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      staticLayerRef.current = null;
      vehicleLayerRef.current = null;
    };
  }, []);

  // Draw road network, congestion colors, selected route overlay & nodes
  useEffect(() => {
    const layer = staticLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const mandatorySet = new Set(selectedRoute?.mandatoryStops ?? []);

    // Road edges
    for (const edge of PUNO_EDGES) {
      const n1 = NODE_BY_ID.get(edge.from);
      const n2 = NODE_BY_ID.get(edge.to);
      if (!n1 || !n2) continue;

      const st = simulation.edgeStates[edge.id];
      const color = st?.isClosed ? "#ef4444" : getLosColor(st?.los ?? "A");
      const isSelected = selectedEdgeId === edge.id;
      const weight =
        edge.hierarchy === "arterial_periferica"
          ? 6
          : edge.hierarchy === "corredor_estructurador"
            ? 5
            : 3.5;

      const line = L.polyline(
        [
          [n1.lat, n1.lng],
          [n2.lat, n2.lng],
        ],
        {
          color,
          weight: isSelected ? weight + 3 : weight,
          opacity: selectedRouteId && !isSelected ? 0.35 : 0.9,
          dashArray: st?.isClosed ? "7 7" : undefined,
        }
      );

      line.bindTooltip(
        `<div style="font-size:11px;line-height:1.35">
          <strong>${edge.streetName}</strong><br/>
          LOS ${st?.los ?? "A"} · Sat. ${Math.round((st?.saturationRatio ?? 0) * 100)}% · ${st?.currentSpeedKmh ?? 30} km/h
        </div>`,
        { sticky: true, direction: "top" }
      );

      line.on("click", () => {
        onSelectEdge(edge.id === selectedEdgeId ? null : edge.id);
      });
      line.addTo(layer);
    }

    // Selected route before/after comparison overlays
    if (selectedRoute) {
      if (showOriginalOverlay && selectedRoute.wasRedirected) {
        const origCoords = selectedRoute.originalPath
          .map((id) => NODE_BY_ID.get(id))
          .filter((n): n is NonNullable<typeof n> => Boolean(n))
          .map((n): [number, number] => [n.lat, n.lng]);

        L.polyline(origCoords, {
          color: "#fb7185",
          weight: 5,
          opacity: 0.9,
          dashArray: "8 8",
        }).addTo(layer);
      }

      const activeCoords = selectedRoute.activePath
        .map((id) => NODE_BY_ID.get(id))
        .filter((n): n is NonNullable<typeof n> => Boolean(n))
        .map((n): [number, number] => [n.lat, n.lng]);

      L.polyline(activeCoords, {
        color: selectedRoute.wasRedirected ? "#22d3ee" : selectedRoute.color,
        weight: 6,
        opacity: 0.96,
      }).addTo(layer);
    }

    // Nodes
    for (const node of PUNO_NODES) {
      const isMandatory = mandatorySet.has(node.id);
      const isEndpoint =
        selectedRoute &&
        (selectedRoute.originNodeId === node.id ||
          selectedRoute.destinationNodeId === node.id);

      const marker = L.circleMarker([node.lat, node.lng], {
        radius: isEndpoint ? 7 : isMandatory ? 6.5 : node.isMajorStop ? 4.5 : 3,
        color: "#08121e",
        weight: 1.5,
        fillColor: isEndpoint
          ? "#22d3ee"
          : isMandatory
            ? "#f59e0b"
            : node.isMajorStop
              ? "#e2e8f0"
              : "#64748b",
        fillOpacity: 0.95,
      });

      marker.bindTooltip(
        `<strong>${node.name}</strong>${isMandatory ? " (Parada obligatoria)" : ""}`,
        { direction: "top" }
      );
      marker.addTo(layer);
    }
  }, [
    simulation.edgeStates,
    selectedRoute,
    selectedRouteId,
    selectedEdgeId,
    showOriginalOverlay,
    onSelectEdge,
  ]);

  // Animate combis smoothly on the Leaflet map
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
        const a = NODE_BY_ID.get(route.activePath[i]);
        const b = NODE_BY_ID.get(route.activePath[i + 1]);
        if (!a || !b) continue;
        const edge = findEdgeBetween(a.id, b.id);
        const st = edge ? simulation.edgeStates[edge.id] : undefined;
        const len = Math.hypot(b.lat - a.lat, b.lng - a.lng);
        totalLen += len;
        segments.push({
          lat1: a.lat,
          lng1: a.lng,
          lat2: b.lat,
          lng2: b.lng,
          len,
          speedKmh: st?.currentSpeedKmh ?? 24,
        });
      }

      const count = Math.min(3, Math.max(2, Math.round(route.fleetUnitsPerHour / 26)));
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
          radius: isSelected ? 6.5 : 5,
          color: "#04101d",
          weight: 1.5,
          fillColor:
            track.route.wasRedirected && simulation.config.algorithmEnabled
              ? "#22d3ee"
              : track.route.color,
          fillOpacity: dimmed ? 0.25 : 0.96,
        });
        m.bindTooltip(`${track.route.rtuCode} · ${track.route.companyName}`, {
          direction: "top",
        });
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
        for (let i = 0; i < track.count; i++) {
          const vid = `${track.route.routeId}-l${i}`;
          const prev =
            progressRef.current.get(vid) ?? (track.totalLen / track.count) * i;

          let acc = 0;
          let activeSeg = track.segments[0];
          let localOffset = 0;
          for (const seg of track.segments) {
            if (prev <= acc + seg.len || seg === track.segments[track.segments.length - 1]) {
              activeSeg = seg;
              localOffset = Math.max(0, prev - acc);
              break;
            }
            acc += seg.len;
          }
          if (!activeSeg) continue;

          const degPerSec = Math.max(0.00045, activeSeg.speedKmh * 0.000095) * simSpeed;
          const nextDist = isPlaying
            ? (prev + degPerSec * dtSec) % track.totalLen
            : prev;
          progressRef.current.set(vid, nextDist);

          const t = activeSeg.len > 0 ? Math.min(1, localOffset / activeSeg.len) : 0;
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

  return <div ref={containerRef} className="h-full w-full" />;
}
