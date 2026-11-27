"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PUNO_EDGES, PUNO_LAKE_SHORELINE, PUNO_NODES } from "@/data/punoNetwork";
import { getLosColor, getRouteClassShort } from "@/lib/formatters";
import { findEdgeBetween } from "@/lib/routingEngine";
import {
  EdgeTrafficState,
  RouteSimulationResult,
  SimulationOutput,
} from "@/types/traffic";

interface PunoVectorMapProps {
  simulation: SimulationOutput;
  selectedRouteId: string | null;
  selectedEdgeId: string | null;
  onSelectRoute: (routeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  isPlaying: boolean;
  simSpeed: number;
  showOriginalOverlay: boolean;
}

interface AnimatedVehicle {
  id: string;
  routeId: string;
  rtuCode: string;
  color: string;
  routeClass: RouteSimulationResult["routeClass"];
  wasRedirected: boolean;
  x: number;
  y: number;
  angleDeg: number;
}

// Bounding box covering Alto Puno (-15.812) down to Jayllihuaya (-15.874) and Circunvalacion (-70.033) to Titicaca (-69.980)
const MIN_LAT = -15.878;
const MAX_LAT = -15.808;
const MIN_LNG = -70.039;
const MAX_LNG = -69.974;
const VIEW_W = 1000;
const VIEW_H = 740;
const PAD = 42;

function project(lat: number, lng: number): { x: number; y: number } {
  const xNorm = (lng - MIN_LNG) / (MAX_LNG - MIN_LNG);
  const yNorm = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);
  return {
    x: PAD + xNorm * (VIEW_W - PAD * 2),
    y: PAD + yNorm * (VIEW_H - PAD * 2),
  };
}

const NODE_COORDS = new Map(
  PUNO_NODES.map((n) => [n.id, { ...n, ...project(n.lat, n.lng) }])
);

export default function PunoVectorMap({
  simulation,
  selectedRouteId,
  selectedEdgeId,
  onSelectRoute,
  onSelectEdge,
  isPlaying,
  simSpeed,
  showOriginalOverlay,
}: PunoVectorMapProps) {
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [vehicles, setVehicles] = useState<AnimatedVehicle[]>([]);
  const progressRef = useRef<Map<string, number>>(new Map());

  const selectedRoute = useMemo(
    () => simulation.routeResults.find((r) => r.routeId === selectedRouteId) ?? null,
    [simulation.routeResults, selectedRouteId]
  );

  // Build Lake Titicaca polygon on the east side of Puno
  const lakePolygonPoints = useMemo(() => {
    const shore = PUNO_LAKE_SHORELINE.map(([lat, lng]) => {
      const p = project(lat, lng);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    });
    const topRight = `${VIEW_W + 80},-40`;
    const bottomRight = `${VIEW_W + 80},${VIEW_H + 80}`;
    return [...shore, bottomRight, topRight].join(" ");
  }, []);

  // Build polyline path string helper
  const buildPolyline = (nodeIds: string[]): string => {
    return nodeIds
      .map((id) => NODE_COORDS.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
  };

  // Precompute segment geometry & speeds for each active route for 60fps vehicle motion
  const routeMotionTracks = useMemo(() => {
    return simulation.routeResults.map((route) => {
      const segments: {
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        lenPx: number;
        speedKmh: number;
      }[] = [];
      let totalLen = 0;

      for (let i = 0; i < route.activePath.length - 1; i++) {
        const a = NODE_COORDS.get(route.activePath[i]);
        const b = NODE_COORDS.get(route.activePath[i + 1]);
        if (!a || !b) continue;
        const edge = findEdgeBetween(a.id, b.id);
        const edgeState = edge ? simulation.edgeStates[edge.id] : undefined;
        const lenPx = Math.hypot(b.x - a.x, b.y - a.y);
        totalLen += lenPx;
        segments.push({
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          lenPx,
          speedKmh: edgeState?.currentSpeedKmh ?? 24,
        });
      }

      // Spawn 3-4 combis per route spaced evenly
      const count = Math.min(4, Math.max(2, Math.round(route.fleetUnitsPerHour / 22)));
      return { route, segments, totalLen: Math.max(1, totalLen), count };
    });
  }, [simulation.routeResults, simulation.edgeStates]);

  // Smooth requestAnimationFrame simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const computeVehicles = (dtSec: number) => {
      const next: AnimatedVehicle[] = [];
      for (const track of routeMotionTracks) {
        for (let i = 0; i < track.count; i++) {
          const vid = `${track.route.routeId}-v${i}`;
          const prevDist =
            progressRef.current.get(vid) ?? (track.totalLen / track.count) * i;

          // Find current segment to scale speed realistically by local congestion!
          let acc = 0;
          let activeSeg = track.segments[0];
          let localOffset = 0;

          for (const seg of track.segments) {
            if (prevDist <= acc + seg.lenPx || seg === track.segments[track.segments.length - 1]) {
              activeSeg = seg;
              localOffset = Math.max(0, prevDist - acc);
              break;
            }
            acc += seg.lenPx;
          }

          if (!activeSeg) continue;
          // Speed in px/sec scaled by actual km/h on that Puno road segment
          const pxPerSec = Math.max(7, activeSeg.speedKmh * 1.45) * simSpeed;
          const nextDist = isPlaying
            ? (prevDist + pxPerSec * dtSec) % track.totalLen
            : prevDist;
          progressRef.current.set(vid, nextDist);

          const t = activeSeg.lenPx > 0 ? Math.min(1, localOffset / activeSeg.lenPx) : 0;
          const x = activeSeg.x1 + (activeSeg.x2 - activeSeg.x1) * t;
          const y = activeSeg.y1 + (activeSeg.y2 - activeSeg.y1) * t;
          const angleDeg =
            (Math.atan2(activeSeg.y2 - activeSeg.y1, activeSeg.x2 - activeSeg.x1) * 180) /
            Math.PI;

          next.push({
            id: vid,
            routeId: track.route.routeId,
            rtuCode: track.route.rtuCode,
            color: track.route.color,
            routeClass: track.route.routeClass,
            wasRedirected: track.route.wasRedirected,
            x,
            y,
            angleDeg,
          });
        }
      }
      setVehicles(next);
    };

    const tick = (now: number) => {
      const dtSec = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      computeVehicles(dtSec);
      if (isPlaying) {
        rafId = requestAnimationFrame(tick);
      }
    };

    computeVehicles(0);
    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafId);
  }, [routeMotionTracks, isPlaying, simSpeed]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((z) => Math.max(0.85, Math.min(2.8, Number((z * factor).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).dataset.interactive === "true") return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const activeHoveredState: EdgeTrafficState | null = hoveredEdgeId
    ? simulation.edgeStates[hoveredEdgeId] ?? null
    : null;

  const mandatoryStopSet = useMemo(
    () => new Set(selectedRoute?.mandatoryStops ?? []),
    [selectedRoute]
  );

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#071422] select-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern
            id="punoGrid"
            width="44"
            height="44"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 44 0 L 0 0 0 44"
              fill="none"
              stroke="#12263c"
              strokeWidth="0.7"
            />
          </pattern>
          <linearGradient id="titicacaWater" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0a2944" />
            <stop offset="100%" stopColor="#06192c" />
          </linearGradient>
          <filter id="cyanGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g
          transform={`translate(${pan.x} ${pan.y}) translate(${VIEW_W / 2} ${VIEW_H / 2}) scale(${zoom}) translate(${-VIEW_W / 2} ${-VIEW_H / 2})`}
        >
          {/* Base topographic grid */}
          <rect
            x={-200}
            y={-200}
            width={VIEW_W + 400}
            height={VIEW_H + 400}
            fill="url(#punoGrid)"
          />

          {/* Western highland contour lines (Cerros Huajsapata / Azoguini) */}
          <path
            d="M 40,80 Q 125,210 115,360 T 175,650"
            fill="none"
            stroke="#172c44"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            d="M 10,120 Q 95,240 85,390 T 135,680"
            fill="none"
            stroke="#132539"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <text
            x={64}
            y={315}
            fill="#476484"
            fontSize="10"
            fontWeight="500"
            transform="rotate(-82 64 315)"
          >
            Cerro Huajsapata / Anillo Oeste
          </text>

          {/* Lake Titicaca Bay */}
          <polygon
            points={lakePolygonPoints}
            fill="url(#titicacaWater)"
            stroke="#1b4d74"
            strokeWidth="2"
          />
          <text
            x={790}
            y={245}
            fill="#3877a8"
            fontSize="14"
            fontWeight="600"
            letterSpacing="0.06em"
          >
            Lago Titicaca
          </text>
          <text x={790} y={263} fill="#2b5d85" fontSize="10">
            Bahía Interior de Puno · 3,812 m
          </text>

          {/* Subtle Historic Core Zone Marker */}
          <ellipse
            cx={295}
            cy={370}
            rx={118}
            ry={88}
            fill="rgba(245, 158, 11, 0.035)"
            stroke="rgba(245, 158, 11, 0.16)"
            strokeWidth="1"
            strokeDasharray="5 5"
          />
          <text x={200} y={295} fill="#8a7243" fontSize="9.5" fontWeight="500">
            Casco Histórico / Mercados
          </text>

          {/* Road Network Edges */}
          {PUNO_EDGES.map((edge) => {
            const n1 = NODE_COORDS.get(edge.from);
            const n2 = NODE_COORDS.get(edge.to);
            if (!n1 || !n2) return null;
            const st = simulation.edgeStates[edge.id];
            const color = st?.isClosed ? "#ef4444" : getLosColor(st?.los ?? "A");
            const isSelected = selectedEdgeId === edge.id;
            const isHovered = hoveredEdgeId === edge.id;
            const baseWidth =
              edge.hierarchy === "arterial_periferica"
                ? 5.2
                : edge.hierarchy === "corredor_estructurador"
                  ? 4.4
                  : edge.hierarchy === "via_colectora"
                    ? 3.2
                    : 2.3;

            const dimmed = Boolean(selectedRouteId) && !isSelected && !isHovered;

            return (
              <g key={edge.id}>
                {/* Glow halo for congested/closed edges */}
                {(st?.isCongested || st?.isClosed) && (
                  <line
                    x1={n1.x}
                    y1={n1.y}
                    x2={n2.x}
                    y2={n2.y}
                    stroke={st.isClosed ? "#ef4444" : "#f97316"}
                    strokeWidth={baseWidth + 7}
                    strokeLinecap="round"
                    opacity={dimmed ? 0.14 : 0.28}
                  />
                )}

                {/* Main road segment */}
                <line
                  x1={n1.x}
                  y1={n1.y}
                  x2={n2.x}
                  y2={n2.y}
                  stroke={color}
                  strokeWidth={isSelected || isHovered ? baseWidth + 2 : baseWidth}
                  strokeLinecap="round"
                  strokeDasharray={st?.isClosed ? "6 5" : undefined}
                  opacity={dimmed ? 0.28 : 0.92}
                />

                {/* Wide invisible hit target for easy clicking */}
                <line
                  x1={n1.x}
                  y1={n1.y}
                  x2={n2.x}
                  y2={n2.y}
                  stroke="transparent"
                  strokeWidth={16}
                  data-interactive="true"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEdge(edge.id === selectedEdgeId ? null : edge.id);
                  }}
                />

                {/* Closed X badge on midpoint */}
                {st?.isClosed && (
                  <g
                    transform={`translate(${(n1.x + n2.x) / 2} ${(n1.y + n2.y) / 2})`}
                    pointerEvents="none"
                  >
                    <circle
                      r={9}
                      fill="#7f1d1d"
                      stroke="#fca5a5"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M -3.5,-3.5 L 3.5,3.5 M 3.5,-3.5 L -3.5,3.5"
                      stroke="#fef2f2"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Congestion radar pulse on critical non-closed bottlenecks */}
                {!st?.isClosed && st && (st.los === "E" || st.los === "F") && (
                  <circle
                    cx={(n1.x + n2.x) / 2}
                    cy={(n1.y + n2.y) / 2}
                    r={7}
                    fill="none"
                    stroke={st.los === "F" ? "#ef4444" : "#f97316"}
                    strokeWidth="1.6"
                    className="radar-pulse"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Selected Route Comparison: Original Congested Path (dashed red) vs Active Redirected Path (glowing cyan) */}
          {selectedRoute && (
            <g pointerEvents="none">
              {showOriginalOverlay && selectedRoute.wasRedirected && (
                <polyline
                  points={buildPolyline(selectedRoute.originalPath)}
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="8 6"
                  opacity="0.88"
                />
              )}
              <polyline
                points={buildPolyline(selectedRoute.activePath)}
                fill="none"
                stroke={selectedRoute.wasRedirected ? "#22d3ee" : selectedRoute.color}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#cyanGlow)"
                opacity="0.95"
              />
              <polyline
                points={buildPolyline(selectedRoute.activePath)}
                fill="none"
                stroke="#ecfeff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 14"
                className="animated-route-flow"
              />
            </g>
          )}

          {/* Road Nodes & Landmarks */}
          {PUNO_NODES.map((node) => {
            const p = NODE_COORDS.get(node.id);
            if (!p) return null;
            const isMandatory = mandatoryStopSet.has(node.id);
            const isEndpoint =
              selectedRoute &&
              (selectedRoute.originNodeId === node.id ||
                selectedRoute.destinationNodeId === node.id);

            const r = isEndpoint ? 7 : isMandatory ? 6.5 : node.isMajorStop ? 4.5 : 3;
            const fill = isEndpoint
              ? "#22d3ee"
              : isMandatory
                ? "#f59e0b"
                : node.isMajorStop
                  ? "#dbeafe"
                  : "#64748b";

            return (
              <g key={node.id}>
                {(isMandatory || isEndpoint) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 5}
                    fill={isEndpoint ? "rgba(34,211,238,0.22)" : "rgba(245,158,11,0.24)"}
                    stroke={isEndpoint ? "#22d3ee" : "#f59e0b"}
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={fill}
                  stroke="#08121e"
                  strokeWidth="1.5"
                />
                {(node.isMajorStop || isMandatory || isEndpoint || zoom >= 1.35) && (
                  <text
                    x={p.x + (node.zone === "riberena" ? 8 : -7)}
                    y={p.y - 7}
                    textAnchor={node.zone === "riberena" ? "start" : "end"}
                    fill={
                      isMandatory
                        ? "#fcd34d"
                        : isEndpoint
                          ? "#67e8f9"
                          : node.isMajorStop
                            ? "#cbd5e1"
                            : "#7c95b3"
                    }
                    fontSize={isMandatory || isEndpoint ? "10.5" : "9.2"}
                    fontWeight={isMandatory || isEndpoint ? "600" : "500"}
                    style={{
                      paintOrder: "stroke",
                      stroke: "#071422",
                      strokeWidth: "3px",
                      strokeLinejoin: "round",
                    }}
                    pointerEvents="none"
                  >
                    {node.shortName}
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Combis / Colectivos */}
          {vehicles.map((v) => {
            const isSelected = selectedRouteId === v.routeId;
            const hiddenByFilter = Boolean(selectedRouteId) && !isSelected;
            return (
              <g
                key={v.id}
                transform={`translate(${v.x} ${v.y}) rotate(${v.angleDeg})`}
                opacity={hiddenByFilter ? 0.22 : 1}
                data-interactive="true"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRoute(v.routeId === selectedRouteId ? null : v.routeId);
                }}
              >
                <rect
                  x={-7}
                  y={-4.2}
                  width={14}
                  height={8.4}
                  rx={2.6}
                  fill={v.wasRedirected && simulation.config.algorithmEnabled ? "#22d3ee" : v.color}
                  stroke="#04101d"
                  strokeWidth="1.3"
                />
                {/* Windshield indicator showing direction */}
                <rect x={2.6} y={-2.8} width={2.5} height={5.6} rx={0.8} fill="#08121e" />
                {isSelected && (
                  <circle
                    r={12}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="1.5"
                    opacity="0.7"
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Top-Left Zoom Controls */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1 rounded-lg border border-[#223752] bg-[#0c1828]/90 p-1 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.8, Number((z * 1.2).toFixed(2))))}
          className="rounded px-2.5 py-1 font-mono text-xs text-slate-200 hover:bg-[#192c46]"
          aria-label="Acercar mapa"
        >
          +
        </button>
        <span className="px-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Number((z / 1.2).toFixed(2))))}
          className="rounded px-2.5 py-1 font-mono text-xs text-slate-200 hover:bg-[#192c46]"
          aria-label="Alejar mapa"
        >
          -
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="ml-1 rounded border-l border-[#223752] px-2.5 py-1 text-[11px] text-slate-300 hover:bg-[#192c46]"
        >
          Centrar
        </button>
      </div>

      {/* Floating Legend Bottom-Right */}
      <div className="pointer-events-none absolute right-4 bottom-4 z-10 hidden flex-wrap items-center gap-3 rounded-lg border border-[#223752] bg-[#0c1828]/90 px-3 py-2 text-[11px] text-slate-300 backdrop-blur-md sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Fluido (A-B)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Alerta (C-D)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Crítico / Cierre (E-F)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded bg-cyan-400" /> Ruta redirigida
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 border-t-2 border-dashed border-rose-400" /> Ruta original
        </span>
      </div>

      {/* Hover Edge Telemetry Popover */}
      {activeHoveredState && (
        <div className="pointer-events-none absolute top-4 left-4 z-20 max-w-xs rounded-lg border border-[#2c4668] bg-[#0c1828]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-100">
              {activeHoveredState.streetName}
            </p>
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold"
              style={{
                backgroundColor: `${getLosColor(activeHoveredState.los)}25`,
                color: getLosColor(activeHoveredState.los),
              }}
            >
              LOS {activeHoveredState.los}
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-300 tabular-nums">
            <div>
              <span className="block text-[10px] text-slate-400">Saturación</span>
              {Math.round(activeHoveredState.saturationRatio * 100)}%
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Velocidad</span>
              {activeHoveredState.currentSpeedKmh} km/h
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Flujo</span>
              {activeHoveredState.volumeVehPerHour} v/h
            </div>
          </div>
          {activeHoveredState.activeIncidentTitles.length > 0 && (
            <p className="mt-1.5 text-[11px] text-amber-300">
              {activeHoveredState.activeIncidentTitles[0]}
            </p>
          )}
          <p className="mt-1 text-[10px] text-slate-400">
            Clic en el tramo para inspeccionar o inyectar incidente
          </p>
        </div>
      )}

      {/* Selected Route Floating Pill */}
      {selectedRoute && (
        <div className="absolute top-4 right-4 z-20 max-w-sm rounded-lg border border-cyan-500/35 bg-[#0c1828]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                {selectedRoute.rtuCode}
              </span>
              <span className="text-xs font-medium text-slate-100">
                {getRouteClassShort(selectedRoute.routeClass)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectRoute(null)}
              className="text-xs text-slate-400 hover:text-slate-100"
            >
              Ver todas
            </button>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-slate-300">
            {selectedRoute.strategyLabel}
          </p>
          <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-rose-300">
              Antes: {selectedRoute.originalTimeMin} min
            </span>
            <span className="text-cyan-300">
              Ahora: {selectedRoute.activeTimeMin} min
            </span>
            {selectedRoute.timeSavedMin > 0 && (
              <span className="font-semibold text-emerald-400">
                -{selectedRoute.timeSavedMin} min
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
