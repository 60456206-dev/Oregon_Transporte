"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { PUNO_EDGES, PUNO_LAKE_SHORELINE, PUNO_NODES } from "@/data/punoNetwork";
import { getLosColor, getRouteClassShort } from "@/lib/formatters";
import {
  buildPathGeometry,
  findEdgeBetween,
  getEdgeGeometryDirected,
} from "@/lib/routingEngine";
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

// Calibrated real geographic bounds of Puno with true cos(lat) proportion
const MIN_LAT = -15.8825;
const MAX_LAT = -15.8045;
const MIN_LNG = -70.0410;
const MAX_LNG = -69.9690;
const COS_PUNO = Math.cos((-15.842 * Math.PI) / 180);
const VIEW_W = 1000;
const VIEW_H = 740;
const PAD = 38;

const GEO_W = (MAX_LNG - MIN_LNG) * COS_PUNO;
const GEO_H = MAX_LAT - MIN_LAT;
const SCALE = Math.min((VIEW_W - PAD * 2) / GEO_W, (VIEW_H - PAD * 2) / GEO_H);
const OFFSET_X = (VIEW_W - GEO_W * SCALE) / 2;
const OFFSET_Y = (VIEW_H - GEO_H * SCALE) / 2;

function project(lat: number, lng: number): { x: number; y: number } {
  return {
    x: OFFSET_X + (lng - MIN_LNG) * COS_PUNO * SCALE,
    y: OFFSET_Y + (MAX_LAT - lat) * SCALE,
  };
}

function projectCoordsToSvg(coords: [number, number][]): string {
  return coords
    .map(([lat, lng]) => {
      const p = project(lat, lng);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
}

function getProjectedMidpoint(coords: [number, number][]): { x: number; y: number } {
  const pts = coords.map(([lat, lng]) => project(lat, lng));
  if (pts.length === 0) return { x: VIEW_W / 2, y: VIEW_H / 2 };
  if (pts.length === 1) return pts[0];
  let total = 0;
  const lens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    lens.push(d);
    total += d;
  }
  const half = total / 2;
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] >= half && lens[i] > 0) {
      const t = (half - acc) / lens[i];
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
      };
    }
    acc += lens[i];
  }
  return pts[Math.floor(pts.length / 2)];
}

const NODE_COORDS = new Map(
  PUNO_NODES.map((n) => [n.id, { ...n, ...project(n.lat, n.lng) }])
);

const EDGE_SVG_CACHE = new Map(
  PUNO_EDGES.map((edge) => [
    edge.id,
    {
      points: projectCoordsToSvg(edge.geometry),
      mid: getProjectedMidpoint(edge.geometry),
    },
  ])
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

  const lakePolygonPoints = useMemo(() => {
    const shore = PUNO_LAKE_SHORELINE.map(([lat, lng]) => {
      const p = project(lat, lng);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    });
    const topRight = `${VIEW_W + 140},-60`;
    const bottomRight = `${VIEW_W + 140},${VIEW_H + 80}`;
    return [...shore, bottomRight, topRight].join(" ");
  }, []);

  const historicCoreCenter = useMemo(() => project(-15.8398, -70.0252), []);
  const lakeLabelPos = useMemo(() => project(-15.8360, -69.9910), []);
  const cerroLabelPos = useMemo(() => project(-15.8390, -70.0365), []);

  const selectedOriginalSvg = useMemo(
    () =>
      selectedRoute ? projectCoordsToSvg(buildPathGeometry(selectedRoute.originalPath)) : "",
    [selectedRoute]
  );

  const selectedActiveSvg = useMemo(
    () =>
      selectedRoute ? projectCoordsToSvg(buildPathGeometry(selectedRoute.activePath)) : "",
    [selectedRoute]
  );

  // Motion tracks follow EVERY real curve sub-segment of edge.geometry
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
        const fromId = route.activePath[i];
        const toId = route.activePath[i + 1];
        const edge = findEdgeBetween(fromId, toId);
        const edgeState = edge ? simulation.edgeStates[edge.id] : undefined;
        const speedKmh = edgeState?.currentSpeedKmh ?? 24;
        const geom = getEdgeGeometryDirected(fromId, toId);

        for (let k = 0; k < geom.length - 1; k++) {
          const p1 = project(geom[k][0], geom[k][1]);
          const p2 = project(geom[k + 1][0], geom[k + 1][1]);
          const lenPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          if (lenPx <= 0.05) continue;
          totalLen += lenPx;
          segments.push({
            x1: p1.x,
            y1: p1.y,
            x2: p2.x,
            y2: p2.y,
            lenPx,
            speedKmh,
          });
        }
      }

      const count = Math.min(4, Math.max(2, Math.round(route.fleetUnitsPerHour / 22)));
      return { route, segments, totalLen: Math.max(1, totalLen), count };
    });
  }, [simulation.routeResults, simulation.edgeStates]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const computeVehicles = (dtSec: number) => {
      const next: AnimatedVehicle[] = [];
      for (const track of routeMotionTracks) {
        if (track.segments.length === 0) continue;
        for (let i = 0; i < track.count; i++) {
          const vid = `${track.route.routeId}-v${i}`;
          const prevDist =
            (progressRef.current.get(vid) ?? (track.totalLen / track.count) * i) %
            track.totalLen;

          let acc = 0;
          let activeSeg = track.segments[0];
          let localOffset = 0;

          for (const seg of track.segments) {
            if (
              prevDist <= acc + seg.lenPx ||
              seg === track.segments[track.segments.length - 1]
            ) {
              activeSeg = seg;
              localOffset = Math.max(0, prevDist - acc);
              break;
            }
            acc += seg.lenPx;
          }

          if (!activeSeg) continue;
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
    setZoom((z) => Math.max(0.85, Math.min(3.2, Number((z * factor).toFixed(2)))));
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
      className="relative h-full w-full overflow-hidden bg-[#0c0c0e] select-none"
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
            id="punoDotGrid"
            width="36"
            height="36"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="0.8" fill="#1e1e23" />
          </pattern>
          <linearGradient id="titicacaMatte" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#121820" />
            <stop offset="100%" stopColor="#0d1218" />
          </linearGradient>
        </defs>

        <g
          transform={`translate(${pan.x} ${pan.y}) translate(${VIEW_W / 2} ${VIEW_H / 2}) scale(${zoom}) translate(${-VIEW_W / 2} ${-VIEW_H / 2})`}
        >
          {/* Matte dotted architectural canvas */}
          <rect
            x={-240}
            y={-240}
            width={VIEW_W + 480}
            height={VIEW_H + 480}
            fill="url(#punoDotGrid)"
          />

          {/* Western elevation contour lines (Cerro Huajsapata) */}
          <path
            d="M 160,70 Q 210,210 190,360 T 275,650"
            fill="none"
            stroke="#1e1e24"
            strokeWidth="1.2"
            strokeDasharray="5 6"
          />
          <path
            d="M 130,110 Q 178,240 160,390 T 235,680"
            fill="none"
            stroke="#18181d"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <text
            x={cerroLabelPos.x - 16}
            y={cerroLabelPos.y}
            fill="#52525b"
            fontSize="10"
            fontWeight="500"
            transform={`rotate(-82 ${cerroLabelPos.x - 16} ${cerroLabelPos.y})`}
          >
            Cerro Huajsapata · Anillo Circunvalación
          </text>

          {/* Lake Titicaca — real Puno Bay shoreline */}
          <polygon
            points={lakePolygonPoints}
            fill="url(#titicacaMatte)"
            stroke="#242e38"
            strokeWidth="1.5"
          />
          <text
            x={lakeLabelPos.x}
            y={lakeLabelPos.y}
            fill="#5a6b7d"
            fontSize="13.5"
            fontWeight="600"
            letterSpacing="0.04em"
          >
            Lago Titicaca
          </text>
          <text x={lakeLabelPos.x} y={lakeLabelPos.y + 18} fill="#445160" fontSize="10">
            Bahía Interior · 3,812 m
          </text>

          {/* Subtle Historic Core Zone Marker */}
          <ellipse
            cx={historicCoreCenter.x}
            cy={historicCoreCenter.y}
            rx={78}
            ry={64}
            fill="rgba(255, 255, 255, 0.018)"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          <text
            x={historicCoreCenter.x - 74}
            y={historicCoreCenter.y - 68}
            fill="#71717a"
            fontSize="9.2"
            fontWeight="500"
          >
            Casco Histórico (Jr. Lima peatonal)
          </text>

          {/* Real Street-Following Road Network Edges */}
          {PUNO_EDGES.map((edge) => {
            const cached = EDGE_SVG_CACHE.get(edge.id);
            if (!cached) return null;
            const st = simulation.edgeStates[edge.id];
            const color = st?.isClosed ? "#bd4f57" : getLosColor(st?.los ?? "A");
            const isSelected = selectedEdgeId === edge.id;
            const isHovered = hoveredEdgeId === edge.id;
            const baseWidth =
              edge.hierarchy === "arterial_periferica"
                ? 4.6
                : edge.hierarchy === "corredor_estructurador"
                  ? 3.8
                  : edge.hierarchy === "via_colectora"
                    ? 2.8
                    : 2.0;

            const dimmed = Boolean(selectedRouteId) && !isSelected && !isHovered;

            return (
              <g key={edge.id}>
                {/* Road casing */}
                <polyline
                  points={cached.points}
                  fill="none"
                  stroke="#050506"
                  strokeWidth={baseWidth + 2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={dimmed ? 0.25 : 0.78}
                />

                {/* Main curved street segment */}
                <polyline
                  points={cached.points}
                  fill="none"
                  stroke={color}
                  strokeWidth={isSelected || isHovered ? baseWidth + 1.8 : baseWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={st?.isClosed ? "5 5" : undefined}
                  opacity={dimmed ? 0.22 : 0.94}
                />

                {/* Wide interactive hit area */}
                <polyline
                  points={cached.points}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  data-interactive="true"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEdge(edge.id === selectedEdgeId ? null : edge.id);
                  }}
                />

                {/* Closed badge at true road midpoint */}
                {st?.isClosed && (
                  <g
                    transform={`translate(${cached.mid.x} ${cached.mid.y})`}
                    pointerEvents="none"
                  >
                    <circle
                      r={7.5}
                      fill="#2c1518"
                      stroke="#c4545c"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M -2.6,-2.6 L 2.6,2.6 M 2.6,-2.6 L -2.6,2.6"
                      stroke="#f4d0d3"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Subtle pulse on critical bottlenecks */}
                {!st?.isClosed && st && (st.los === "E" || st.los === "F") && (
                  <circle
                    cx={cached.mid.x}
                    cy={cached.mid.y}
                    r={6}
                    fill="none"
                    stroke={st.los === "F" ? "#bd4f57" : "#c4714d"}
                    strokeWidth="1.4"
                    className="radar-pulse"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Selected Route Comparison following exact real street curves */}
          {selectedRoute && (
            <g pointerEvents="none">
              {showOriginalOverlay &&
                selectedRoute.wasRedirected &&
                selectedOriginalSvg && (
                  <polyline
                    points={selectedOriginalSvg}
                    fill="none"
                    stroke="#c4545c"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="7 6"
                    opacity="0.84"
                  />
                )}
              {selectedActiveSvg && (
                <>
                  <polyline
                    points={selectedActiveSvg}
                    fill="none"
                    stroke="#09090b"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.82"
                  />
                  <polyline
                    points={selectedActiveSvg}
                    fill="none"
                    stroke={
                      selectedRoute.wasRedirected ? "#739cc7" : selectedRoute.color
                    }
                    strokeWidth="4.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.96"
                  />
                  <polyline
                    points={selectedActiveSvg}
                    fill="none"
                    stroke="#f4f4f5"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="5 15"
                    className="animated-route-flow"
                    opacity="0.9"
                  />
                </>
              )}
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

            const r = isEndpoint
              ? 6
              : isMandatory
                ? 5.5
                : node.isMajorStop
                  ? 3.8
                  : 2.4;
            const fill = isEndpoint
              ? "#f4f4f5"
              : isMandatory
                ? "#c89452"
                : node.isMajorStop
                  ? "#d4d4d8"
                  : "#52525b";

            return (
              <g key={node.id}>
                {(isMandatory || isEndpoint) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 4}
                    fill={
                      isEndpoint
                        ? "rgba(244,244,245,0.14)"
                        : "rgba(200,148,82,0.18)"
                    }
                    stroke={isEndpoint ? "#e4e4e7" : "#c89452"}
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={fill}
                  stroke="#0a0a0b"
                  strokeWidth="1.4"
                />
                {(node.isMajorStop || isMandatory || isEndpoint || zoom >= 1.45) && (
                  <text
                    x={p.x + (node.zone === "riberena" || node.zone === "sur" ? 8 : -7)}
                    y={p.y - 6}
                    textAnchor={
                      node.zone === "riberena" || node.zone === "sur" ? "start" : "end"
                    }
                    fill={
                      isMandatory
                        ? "#e0b77c"
                        : isEndpoint
                          ? "#fafafa"
                          : node.isMajorStop
                            ? "#d4d4d8"
                            : "#71717a"
                    }
                    fontSize={isMandatory || isEndpoint ? "10" : "8.6"}
                    fontWeight={isMandatory || isEndpoint ? "600" : "500"}
                    style={{
                      paintOrder: "stroke",
                      stroke: "#0c0c0e",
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

          {/* Animated Combis / Colectivos following exact road curves */}
          {vehicles.map((v) => {
            const isSelected = selectedRouteId === v.routeId;
            const hiddenByFilter = Boolean(selectedRouteId) && !isSelected;
            return (
              <g
                key={v.id}
                transform={`translate(${v.x} ${v.y}) rotate(${v.angleDeg})`}
                opacity={hiddenByFilter ? 0.2 : 1}
                data-interactive="true"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRoute(v.routeId === selectedRouteId ? null : v.routeId);
                }}
              >
                <rect
                  x={-6.5}
                  y={-3.8}
                  width={13}
                  height={7.6}
                  rx={2.4}
                  fill={
                    v.wasRedirected && simulation.config.algorithmEnabled
                      ? "#f4f4f5"
                      : v.color
                  }
                  stroke="#09090b"
                  strokeWidth="1.3"
                />
                <rect x={2.4} y={-2.5} width={2.3} height={5} rx={0.7} fill="#18181b" />
                {isSelected && (
                  <circle
                    r={11}
                    fill="none"
                    stroke="#f4f4f5"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom-Left Monochrome Zoom Pill */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-0.5 rounded-full border border-white/[0.1] bg-[#141417]/90 p-1 shadow-xl backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3.2, Number((z * 1.2).toFixed(2))))}
          className="rounded-full px-2.5 py-1 font-mono text-xs text-zinc-200 transition-colors hover:bg-white/[0.08]"
          aria-label="Acercar mapa"
        >
          +
        </button>
        <span className="px-1.5 font-mono text-[11px] text-zinc-400 tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Number((z / 1.2).toFixed(2))))}
          className="rounded-full px-2.5 py-1 font-mono text-xs text-zinc-200 transition-colors hover:bg-white/[0.08]"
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
          className="ml-0.5 rounded-full border-l border-white/[0.08] px-3 py-1 text-[11px] text-zinc-300 transition-colors hover:bg-white/[0.08]"
        >
          Centrar
        </button>
      </div>

      {/* Bottom-Right Subtle Legend */}
      <div className="pointer-events-none absolute right-4 bottom-4 z-10 hidden flex-wrap items-center gap-3.5 rounded-full border border-white/[0.08] bg-[#141417]/90 px-4 py-2 text-[11px] text-zinc-300 shadow-xl backdrop-blur-xl sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4d8f6e]" /> Fluido (A–B)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#c2924e]" /> Alerta (C–D)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#bd4f57]" /> Crítico / Cierre (E–F)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#739cc7]" /> Ruta redirigida
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[#c4545c]" /> Original
        </span>
      </div>

      {/* Hover Edge Telemetry Popover */}
      {activeHoveredState && (
        <div className="pointer-events-none absolute top-4 left-4 z-20 max-w-xs rounded-2xl border border-white/[0.12] bg-[#141417]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-zinc-100">
              {activeHoveredState.streetName}
            </p>
            <span
              className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold"
              style={{
                backgroundColor: `${getLosColor(activeHoveredState.los)}24`,
                color: getLosColor(activeHoveredState.los),
              }}
            >
              LOS {activeHoveredState.los}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-zinc-200 tabular-nums">
            <div>
              <span className="block font-sans text-[10px] text-zinc-500">Saturación</span>
              {Math.round(activeHoveredState.saturationRatio * 100)}%
            </div>
            <div>
              <span className="block font-sans text-[10px] text-zinc-500">Velocidad</span>
              {activeHoveredState.currentSpeedKmh} km/h
            </div>
            <div>
              <span className="block font-sans text-[10px] text-zinc-500">Flujo</span>
              {activeHoveredState.volumeVehPerHour} v/h
            </div>
          </div>
          {activeHoveredState.activeIncidentTitles.length > 0 && (
            <p className="mt-2 text-[11px] text-[#deb578]">
              {activeHoveredState.activeIncidentTitles[0]}
            </p>
          )}
          <p className="mt-1.5 text-[10px] text-zinc-500">
            Clic en el tramo para inspeccionar o inyectar incidente
          </p>
        </div>
      )}

      {/* Selected Route Floating Pill */}
      {selectedRoute && (
        <div className="absolute top-4 right-4 z-20 max-w-sm rounded-2xl border border-white/[0.12] bg-[#141417]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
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
          <p className="mt-1.5 text-[11px] leading-snug text-zinc-300">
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
            <span className="truncate text-[10px] text-zinc-500">
              Trazado real OSM · Escala geográfica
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
