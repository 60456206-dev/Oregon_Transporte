import { PUNO_EDGES, PUNO_NODES } from "@/data/punoNetwork";
import { PUNO_HOURLY_PROFILE } from "@/data/punoSchedule";
import {
  CombiRouteDefinition,
  DetectionAlert,
  EdgeTrafficState,
  HistoricalCalendarEvent,
  IncidentCause,
  LevelOfService,
  NetworkMetrics,
  RoadEdge,
  RoadHierarchy,
  RouteClass,
  RouteSimulationResult,
  SimulationConfig,
  SimulationOutput,
  TrafficIncident,
} from "@/types/traffic";

const NODE_BY_ID = new Map(PUNO_NODES.map((n) => [n.id, n]));
const EDGE_BY_ID = new Map(PUNO_EDGES.map((e) => [e.id, e]));

interface AdjacencyItem {
  to: string;
  edge: RoadEdge;
}

const ADJACENCY: Map<string, AdjacencyItem[]> = (() => {
  const map = new Map<string, AdjacencyItem[]>();
  for (const node of PUNO_NODES) {
    map.set(node.id, []);
  }
  for (const edge of PUNO_EDGES) {
    map.get(edge.from)?.push({ to: edge.to, edge });
    if (edge.bidirectional) {
      map.get(edge.to)?.push({ to: edge.from, edge });
    }
  }
  return map;
})();

const EDGE_PAIR_LOOKUP = (() => {
  const map = new Map<string, RoadEdge>();
  for (const edge of PUNO_EDGES) {
    map.set(`${edge.from}::${edge.to}`, edge);
    if (edge.bidirectional) {
      map.set(`${edge.to}::${edge.from}`, edge);
    }
  }
  return map;
})();

export function findEdgeBetween(fromId: string, toId: string): RoadEdge | undefined {
  return EDGE_PAIR_LOOKUP.get(`${fromId}::${toId}`);
}

export function getNodeName(nodeId: string): string {
  return NODE_BY_ID.get(nodeId)?.shortName ?? nodeId;
}

export function getEdgeById(edgeId: string): RoadEdge | undefined {
  return EDGE_BY_ID.get(edgeId);
}

/**
 * Returns the real OSM road-following polyline [lat, lng][] oriented strictly
 * from `fromId` to `toId` (reversing automatically when traversed in reverse).
 */
export function getEdgeGeometryDirected(
  fromId: string,
  toId: string
): [number, number][] {
  const edge = findEdgeBetween(fromId, toId);
  if (!edge) {
    const a = NODE_BY_ID.get(fromId);
    const b = NODE_BY_ID.get(toId);
    return a && b ? [[a.lat, a.lng], [b.lat, b.lng]] : [];
  }
  if (edge.from === fromId && edge.to === toId) {
    return edge.geometry;
  }
  return [...edge.geometry].reverse();
}

/**
 * Stitches all consecutive real street polylines along a node path into one
 * continuous WGS84 polyline [lat, lng][] without duplicate junction vertices.
 */
export function buildPathGeometry(path: string[]): [number, number][] {
  if (path.length === 0) return [];
  if (path.length === 1) {
    const n = NODE_BY_ID.get(path[0]);
    return n ? [[n.lat, n.lng]] : [];
  }
  const coords: [number, number][] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const seg = getEdgeGeometryDirected(path[i], path[i + 1]);
    if (seg.length === 0) continue;
    if (coords.length === 0) {
      coords.push(...seg);
    } else {
      coords.push(...seg.slice(1));
    }
  }
  return coords;
}

function formatOsmStreetShort(name: string): string {
  return name
    .replace(/^Avenida\s+/i, "Av. ")
    .replace(/^Jirón\s+/i, "Jr. ")
    .replace(/^Pasaje\s+/i, "Psje. ")
    .replace(/^Carretera Longitudinal de la Sierra Sur$/i, "Panamericana Sur");
}

/**
 * Extracts a clean, ordered sequence of real Puno streets traversed along `path`
 * (collapsing consecutive repetitions of the same avenue/street).
 */
export function extractOrderedStreets(path: string[]): string[] {
  const ordered: string[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const edge = findEdgeBetween(path[i], path[i + 1]);
    if (!edge) continue;
    const names =
      edge.osmStreets && edge.osmStreets.length > 0
        ? edge.from === path[i]
          ? edge.osmStreets
          : [...edge.osmStreets].reverse()
        : [edge.streetName];
    for (const raw of names) {
      const clean = formatOsmStreetShort(raw.trim());
      if (!clean) continue;
      if (ordered[ordered.length - 1] !== clean) {
        ordered.push(clean);
      }
    }
  }
  return ordered;
}

/**
 * Builds a real Google Maps Driving Directions URL passing through strategic
 * real road intersections along `path` so users can verify the exact corridor
 * (e.g. Av. Costanera vs Av. El Sol vs Av. Circunvalación) directly in Google Maps.
 */
export function buildGoogleMapsDirectionsUrl(path: string[]): string {
  const nodes = path
    .map((id) => NODE_BY_ID.get(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));
  if (nodes.length < 2) {
    return "https://www.google.com/maps/@-15.8415,-70.0185,14z";
  }

  const origin = nodes[0];
  const dest = nodes[nodes.length - 1];
  const inner = nodes.slice(1, -1);

  // Google Maps supports up to 9 waypoints in the URL API; sample evenly if longer
  const MAX_WP = 8;
  let sampled = inner;
  if (inner.length > MAX_WP) {
    sampled = [];
    for (let i = 0; i < MAX_WP; i++) {
      const idx = Math.round(((i + 1) * (inner.length - 1)) / (MAX_WP + 1));
      const candidate = inner[idx];
      if (candidate && sampled[sampled.length - 1]?.id !== candidate.id) {
        sampled.push(candidate);
      }
    }
  }

  const params = new URLSearchParams({
    api: "1",
    origin: `${origin.lat},${origin.lng}`,
    destination: `${dest.lat},${dest.lng}`,
    travelmode: "driving",
  });
  if (sampled.length > 0) {
    params.set(
      "waypoints",
      sampled.map((n) => `${n.lat},${n.lng}`).join("|")
    );
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function ensureContiguousPath(path: string[]): string[] {
  if (path.length < 2) return path;
  const fixed: string[] = [path[0]];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (a === b) continue;
    if (findEdgeBetween(a, b)) {
      fixed.push(b);
    } else {
      const bridge = runDijkstra(a, b, (edge) => edge.distanceKm);
      if (bridge.length >= 2) {
        fixed.push(...bridge.slice(1));
      } else {
        fixed.push(b);
      }
    }
  }
  return fixed;
}

/**
 * Interpolates hourly demand curve for fractional hours (e.g. 7.5 = 07:30)
 */
export function getHourlyDemandFactor(
  hour: number,
  dayType: SimulationConfig["dayType"]
): number {
  const clamped = Math.max(5, Math.min(22, hour));
  const lowerHour = Math.floor(clamped);
  const upperHour = Math.min(22, Math.ceil(clamped));
  const frac = clamped - lowerHour;

  const p1 = PUNO_HOURLY_PROFILE.find((p) => p.hour === lowerHour) ?? PUNO_HOURLY_PROFILE[0];
  const p2 = PUNO_HOURLY_PROFILE.find((p) => p.hour === upperHour) ?? p1;

  const v1 = p1[dayType];
  const v2 = p2[dayType];
  return v1 + (v2 - v1) * frac;
}

/**
 * Calibrated BPR parameters per Puno street hierarchy
 */
function getBprParams(hierarchy: RoadHierarchy): { alpha: number; beta: number } {
  switch (hierarchy) {
    case "calle_centrica":
      return { alpha: 0.36, beta: 3.6 };
    case "via_colectora":
      return { alpha: 0.28, beta: 3.4 };
    case "corredor_estructurador":
      return { alpha: 0.24, beta: 3.5 };
    case "arterial_periferica":
      return { alpha: 0.16, beta: 3.2 };
  }
}

export function classifyLos(saturationRatio: number, isClosed: boolean): LevelOfService {
  if (isClosed || saturationRatio >= 1.0) return "F";
  if (saturationRatio >= 0.85) return "E";
  if (saturationRatio >= 0.7) return "D";
  if (saturationRatio >= 0.55) return "C";
  if (saturationRatio >= 0.35) return "B";
  return "A";
}

function getCauseLabel(cause: IncidentCause): string {
  switch (cause) {
    case "feria_mercado":
      return "Feria / Comercio en vía";
    case "festividad_pasacalle":
      return "Festividad / Pasacalle";
    case "lluvia_aniego":
      return "Lluvia intensa / Aniego";
    case "hora_punta_combi":
      return "Saturación de combis";
    case "obra_vial":
      return "Obra vial / Desvío";
    case "bloqueo_total":
      return "Bloqueo total de vía";
  }
}

function evaluateEdgeState(
  edge: RoadEdge,
  totalVolume: number,
  activeIncidents: TrafficIncident[],
  rainActive: boolean,
  detectionThreshold: number,
  activeRouteCount: number
): EdgeTrafficState {
  const isClosed = activeIncidents.some((inc) => inc.isClosed);
  const maxSeverity = activeIncidents.reduce(
    (max, inc) => Math.max(max, inc.severity),
    0
  );

  // Capacity degradation from rain + incidents
  let capFactor = 1.0;
  if (rainActive) {
    capFactor *= 1 - edge.rainVulnerability;
  }
  if (isClosed) {
    capFactor *= 0.08;
  } else if (maxSeverity > 0) {
    capFactor *= Math.max(0.26, 1 - maxSeverity * 0.62);
  }

  const effectiveCapacity = Math.max(55, Math.round(edge.capacityVehPerHour * capFactor));
  // Additional friction volume from informal parking / incident bottlenecks
  const incidentFrictionVol = isClosed
    ? effectiveCapacity * 1.4
    : maxSeverity > 0
      ? edge.capacityVehPerHour * maxSeverity * 0.24
      : 0;

  const adjustedVolume = Math.round(totalVolume + incidentFrictionVol);
  const saturationRatio = Number((adjustedVolume / effectiveCapacity).toFixed(3));
  const clampedRatioForBpr = Math.min(2.6, saturationRatio);

  const { alpha, beta } = getBprParams(edge.hierarchy);
  const freeFlowTimeMin = (edge.distanceKm / edge.freeFlowSpeedKmh) * 60;
  const bprMultiplier = isClosed
    ? 8.5
    : 1 + alpha * Math.pow(clampedRatioForBpr, beta);

  const travelTimeMin = Number((freeFlowTimeMin * bprMultiplier).toFixed(2));
  const currentSpeedKmh = Number(
    Math.max(3.5, Math.min(edge.freeFlowSpeedKmh, (edge.distanceKm / travelTimeMin) * 60)).toFixed(1)
  );
  const delayMin = Number(Math.max(0, travelTimeMin - freeFlowTimeMin).toFixed(2));
  const los = classifyLos(saturationRatio, isClosed);
  const isCongested = isClosed || saturationRatio >= detectionThreshold;

  return {
    edgeId: edge.id,
    streetName: edge.streetName,
    hierarchy: edge.hierarchy,
    volumeVehPerHour: adjustedVolume,
    effectiveCapacity,
    saturationRatio,
    currentSpeedKmh,
    freeFlowSpeedKmh: edge.freeFlowSpeedKmh,
    travelTimeMin,
    freeFlowTimeMin: Number(freeFlowTimeMin.toFixed(2)),
    delayMin,
    los,
    isCongested,
    isClosed,
    activeIncidentTitles: activeIncidents.map((i) => i.title),
    activeRouteCount,
  };
}

/**
 * Computes shortest geometric path (ignoring congestion) for custom routes
 * that don't specify a manual baselinePath.
 */
export function computeGeometricBaselinePath(
  originNodeId: string,
  mandatoryStops: string[],
  destinationNodeId: string
): string[] {
  const waypoints = buildWaypoints(originNodeId, mandatoryStops, destinationNodeId);
  const fullPath: string[] = [];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const segment = runDijkstra(waypoints[i], waypoints[i + 1], (edge) => {
      // Traditional Puno combis prefer shortest distance through central avenues
      const centralPreference =
        edge.hierarchy === "corredor_estructurador" || edge.hierarchy === "via_colectora"
          ? 0.88
          : 1.05;
      return edge.distanceKm * centralPreference;
    });
    if (segment.length === 0) continue;
    if (fullPath.length === 0) {
      fullPath.push(...segment);
    } else {
      fullPath.push(...segment.slice(1));
    }
  }
  return fullPath;
}

function buildWaypoints(
  origin: string,
  mandatoryStops: string[],
  destination: string
): string[] {
  const raw = [origin, ...mandatoryStops, destination];
  const deduped: string[] = [];
  for (const id of raw) {
    if (!NODE_BY_ID.has(id)) continue;
    if (deduped[deduped.length - 1] !== id) {
      deduped.push(id);
    }
  }
  return deduped;
}

function runDijkstra(
  startId: string,
  endId: string,
  weightFn: (edge: RoadEdge) => number
): string[] {
  if (startId === endId) return [startId];

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();

  for (const node of PUNO_NODES) {
    dist.set(node.id, Infinity);
  }
  dist.set(startId, 0);

  while (visited.size < PUNO_NODES.length) {
    let current: string | null = null;
    let bestDist = Infinity;
    for (const [nodeId, d] of dist.entries()) {
      if (!visited.has(nodeId) && d < bestDist) {
        bestDist = d;
        current = nodeId;
      }
    }

    if (!current || current === endId) break;
    visited.add(current);

    const neighbors = ADJACENCY.get(current) ?? [];
    for (const { to, edge } of neighbors) {
      if (visited.has(to)) continue;
      const w = weightFn(edge);
      const alt = bestDist + w;
      if (alt < (dist.get(to) ?? Infinity)) {
        dist.set(to, alt);
        prev.set(to, current);
      }
    }
  }

  if (!prev.has(endId)) return [];
  const path: string[] = [];
  let curr: string | undefined = endId;
  while (curr) {
    path.unshift(curr);
    curr = prev.get(curr);
  }
  return path;
}

/**
 * Core differentiated cost function:
 * - Long routes (`ruta_larga`) strongly avoid the historic center & congested spines,
 *   receiving a strong preference for peripheral bypass arteries (Av. Costanera, Av. Circunvalación).
 * - Intermediate routes (`ruta_intermedia`) balance travel time across arterial corridors while serving major hubs.
 * - Short/local routes (`ruta_corta`) prioritize preserving local stop accessibility via nearby collectors
 *   while detouring strictly around blocked or critically saturated segments.
 */
function computeDifferentiatedEdgeCost(
  edge: RoadEdge,
  currentState: EdgeTrafficState,
  routeClass: RouteClass,
  detectionThreshold: number,
  isTargetEndpointMandatory: boolean
): number {
  const baseTime = currentState.travelTimeMin;

  // Hard avoidance of closed roads (festivities / Feria Sabatina closures)
  if (currentState.isClosed) {
    return baseTime * 40 + 120;
  }

  const overload = Math.max(0, currentState.saturationRatio - detectionThreshold * 0.9);
  const congestionPenalty = 1 + overload * (routeClass === "ruta_larga" ? 4.2 : 3.2);

  let hierarchyMultiplier = 1.0;
  if (routeClass === "ruta_larga") {
    if (edge.hierarchy === "arterial_periferica") {
      hierarchyMultiplier = 0.68; // Strongly incentivize Av. Costanera / Circunvalación
    } else if (edge.hierarchy === "calle_centrica") {
      hierarchyMultiplier = isTargetEndpointMandatory ? 1.55 : 3.4;
    } else if (edge.hierarchy === "via_colectora") {
      hierarchyMultiplier = isTargetEndpointMandatory ? 1.15 : 1.75;
    } else if (edge.hierarchy === "corredor_estructurador") {
      hierarchyMultiplier = currentState.saturationRatio >= detectionThreshold * 0.85 ? 1.9 : 1.08;
    }
  } else if (routeClass === "ruta_intermedia") {
    if (edge.hierarchy === "arterial_periferica") {
      hierarchyMultiplier = 0.86;
    } else if (edge.hierarchy === "calle_centrica") {
      hierarchyMultiplier = isTargetEndpointMandatory ? 1.25 : 2.25;
    } else if (edge.hierarchy === "via_colectora") {
      hierarchyMultiplier = 1.08;
    }
  } else {
    // ruta_corta: keep local stops accessible via adjacent collectors, never jump onto peripheral ring highways
    if (edge.hierarchy === "calle_centrica") {
      hierarchyMultiplier = currentState.isCongested ? 1.95 : 1.02;
    } else if (edge.hierarchy === "arterial_periferica") {
      hierarchyMultiplier = 2.4;
    } else if (edge.hierarchy === "via_colectora") {
      hierarchyMultiplier = 0.94;
    }
  }

  return Math.max(0.1, baseTime * hierarchyMultiplier * congestionPenalty);
}

function measurePathMetrics(
  path: string[],
  edgeStates: Record<string, EdgeTrafficState>
): { timeMin: number; distanceKm: number; avgSpeedKmh: number } {
  let timeMin = 0;
  let distanceKm = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const edge = findEdgeBetween(path[i], path[i + 1]);
    if (!edge) continue;
    const state = edgeStates[edge.id];
    timeMin += state ? state.travelTimeMin : (edge.distanceKm / edge.freeFlowSpeedKmh) * 60;
    distanceKm += edge.distanceKm;
  }
  const safeTime = Math.max(0.5, timeMin);
  return {
    timeMin: Number(timeMin.toFixed(1)),
    distanceKm: Number(distanceKm.toFixed(2)),
    avgSpeedKmh: Number(((distanceKm / safeTime) * 60).toFixed(1)),
  };
}

function getPathEdgeIds(path: string[]): string[] {
  const ids: string[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const edge = findEdgeBetween(path[i], path[i + 1]);
    if (edge) ids.push(edge.id);
  }
  return ids;
}

function summarizeCorridorUsed(edgeIds: string[]): string {
  const names = edgeIds
    .map((id) => EDGE_BY_ID.get(id)?.streetName ?? "")
    .filter(Boolean);

  const hasCostanera = names.some((n) => n.includes("Costanera"));
  const hasCircunvalacion = names.some((n) => n.includes("Circunvalación"));
  const hasLaTorre = names.some(
    (n) =>
      n.includes("La Torre") ||
      n.includes("Laykakota") ||
      n.includes("Tacna") ||
      n.includes("Arequipa")
  );
  const hasBolivar = names.some((n) => n.includes("Bolívar"));
  const hasEjercito = names.some((n) => n.includes("Ejército"));
  const hasPanamericana = names.some((n) => n.includes("Panamericana"));

  const tags: string[] = [];
  if (hasCostanera) tags.push("Av. Costanera");
  if (hasCircunvalacion) tags.push("Av. Circunvalación");
  if (hasPanamericana && !hasCostanera && !hasCircunvalacion) tags.push("Panamericana Sur");
  if (hasEjercito && !hasCostanera && !hasCircunvalacion) tags.push("Av. El Ejército");
  if (hasLaTorre) tags.push("Jr. Tacna / Colectoras");
  if (hasBolivar && !hasCostanera) tags.push("Av. Simón Bolívar");

  return tags.length > 0 ? tags.slice(0, 2).join(" y ") : names.slice(0, 2).join(" / ");
}

function buildDecisionExplanation(
  route: CombiRouteDefinition,
  wasRedirected: boolean,
  avoidedStreets: string[],
  activeEdgeIds: string[],
  timeSavedMin: number,
  algorithmEnabled: boolean
): { strategyLabel: string; explanation: string } {
  if (!algorithmEnabled) {
    return {
      strategyLabel: "Modo sin optimización (ruta fija)",
      explanation:
        "El algoritmo de redirección está desactivado; la unidad mantiene su itinerario tradicional incluso sobre vías saturadas o cerradas.",
    };
  }

  const corridor = summarizeCorridorUsed(activeEdgeIds);
  const stopsText =
    route.mandatoryStops.length > 0
      ? route.mandatoryStops.map(getNodeName).join(", ")
      : "sin paradas céntricas obligatorias";

  if (!wasRedirected) {
    return {
      strategyLabel: "Ruta estable — flujo fluido",
      explanation: `No se superó el umbral crítico en el recorrido habitual de ${route.rtuCode}; conserva trazado nominal (${stopsText}).`,
    };
  }

  const avoidedText =
    avoidedStreets.length > 0
      ? avoidedStreets.slice(0, 2).join(" y ")
      : "tramos céntricos saturados";

  if (route.routeClass === "ruta_larga") {
    return {
      strategyLabel: `Desvío Periférico (${corridor})`,
      explanation: `Clasificada como Ruta Larga (${stopsText}): el algoritmo la extrae de ${avoidedText} y la deriva por el corredor periférico ${corridor}, reduciendo ${Math.max(0, timeSavedMin).toFixed(1)} min de viaje y liberando el Cercado.`,
    };
  }

  if (route.routeClass === "ruta_intermedia") {
    return {
      strategyLabel: `Corredor Alterno (${corridor})`,
      explanation: `Ruta Intermedia con parada obligatoria en ${stopsText}: evade congestión en ${avoidedText} migrando hacia ${corridor} sin perder sus nodos hub.`,
    };
  }

  return {
    strategyLabel: `Micro-desvío Local (${corridor})`,
    explanation: `Ruta Local con paradas obligatorias (${stopsText}): preserva el 100% de sus paraderos céntricos rodeando únicamente los tramos congestionados (${avoidedText}) vía ${corridor}.`,
  };
}

/**
 * Main deterministic simulation engine for Puno urban traffic.
 */
export function runPunoSimulation(
  config: SimulationConfig,
  routes: CombiRouteDefinition[],
  incidents: TrafficIncident[],
  activeEvent: HistoricalCalendarEvent | null
): SimulationOutput {
  const hourlyFactor = getHourlyDemandFactor(config.hour, config.dayType);
  const eventMultiplier = activeEvent ? activeEvent.demandMultiplier : 1.0;

  // Filter incidents active at current simulation hour
  const activeIncidentsByEdge = new Map<string, TrafficIncident[]>();
  for (const inc of incidents) {
    if (!inc.active) continue;
    if (config.hour >= inc.startHour && config.hour <= inc.endHour) {
      const list = activeIncidentsByEdge.get(inc.edgeId) ?? [];
      list.push(inc);
      activeIncidentsByEdge.set(inc.edgeId, list);
    }
  }

  // Ensure every route has a valid contiguous baselinePath along real Puno streets
  const normalizedRoutes = routes.map((r) => {
    const validBaseline =
      r.baselinePath && r.baselinePath.length >= 2
        ? ensureContiguousPath(r.baselinePath)
        : computeGeometricBaselinePath(r.originNodeId, r.mandatoryStops, r.destinationNodeId);
    return { ...r, baselinePath: validBaseline };
  });

  // 1. Background vehicular volume (private vehicles, taxis, delivery)
  // Avoid double-counting Saturday hourly surge + eventMultiplier on peripheral/secondary streets
  const bgVolume = new Map<string, number>();
  for (const edge of PUNO_EDGES) {
    const zoneEventScale =
      edge.hierarchy === "arterial_periferica"
        ? Math.pow(eventMultiplier, 0.28)
        : edge.hierarchy === "corredor_estructurador"
          ? Math.pow(eventMultiplier, 0.68)
          : Math.pow(eventMultiplier, 0.54);

    const vol =
      edge.capacityVehPerHour *
      edge.baseDemandFactor *
      hourlyFactor *
      zoneEventScale *
      0.72;
    bgVolume.set(edge.id, vol);
  }

  // 2. Phase A: Baseline volumes (all combis follow baselinePath)
  const baselineVol = new Map(bgVolume);
  const baselineRouteCounts = new Map<string, number>();
  for (const route of normalizedRoutes) {
    const pceFlow = route.fleetUnitsPerHour * 1.9 * config.fleetMultiplier;
    const edgeIds = getPathEdgeIds(route.baselinePath);
    for (const eid of edgeIds) {
      baselineVol.set(eid, (baselineVol.get(eid) ?? 0) + pceFlow);
      baselineRouteCounts.set(eid, (baselineRouteCounts.get(eid) ?? 0) + 1);
    }
  }

  const baselineEdgeStates: Record<string, EdgeTrafficState> = {};
  for (const edge of PUNO_EDGES) {
    baselineEdgeStates[edge.id] = evaluateEdgeState(
      edge,
      baselineVol.get(edge.id) ?? 0,
      activeIncidentsByEdge.get(edge.id) ?? [],
      config.rainActive,
      config.detectionThreshold,
      baselineRouteCounts.get(edge.id) ?? 0
    );
  }

  // 3. Phase B: Differentiated Stop-Aware Rerouting (Long -> Intermediate -> Short)
  const assignedPaths = new Map<string, string[]>();
  const optimizedVol = new Map(bgVolume);
  const optimizedRouteCounts = new Map<string, number>();

  const priorityOrder: Record<RouteClass, number> = {
    ruta_larga: 0,
    ruta_intermedia: 1,
    ruta_corta: 2,
  };

  const sortedRoutes = [...normalizedRoutes].sort(
    (a, b) => priorityOrder[a.routeClass] - priorityOrder[b.routeClass]
  );

  if (!config.algorithmEnabled) {
    for (const r of normalizedRoutes) {
      assignedPaths.set(r.id, r.baselinePath);
    }
  } else {
    // Working live state map updated iteratively as routes are assigned (load balancing)
    const workingEdgeStates: Record<string, EdgeTrafficState> = {};
    const refreshWorkingStates = () => {
      for (const edge of PUNO_EDGES) {
        workingEdgeStates[edge.id] = evaluateEdgeState(
          edge,
          optimizedVol.get(edge.id) ?? 0,
          activeIncidentsByEdge.get(edge.id) ?? [],
          config.rainActive,
          config.detectionThreshold,
          optimizedRouteCounts.get(edge.id) ?? 0
        );
      }
    };

    // Seed initial working state with baseline congestion signal so first routes immediately see bottlenecks
    for (const edge of PUNO_EDGES) {
      workingEdgeStates[edge.id] = baselineEdgeStates[edge.id];
    }

    for (const route of sortedRoutes) {
      const baseEdgeIds = getPathEdgeIds(route.baselinePath);
      const hitsClosure = baseEdgeIds.some(
        (eid) => baselineEdgeStates[eid]?.isClosed || workingEdgeStates[eid]?.isClosed
      );
      const hitsCongestion = baseEdgeIds.some(
        (eid) =>
          baselineEdgeStates[eid]?.isCongested ||
          baselineEdgeStates[eid]?.isClosed ||
          workingEdgeStates[eid]?.isCongested
      );
      const longRouteInCore =
        route.routeClass === "ruta_larga" &&
        baseEdgeIds.some((eid) => {
          const e = EDGE_BY_ID.get(eid);
          const st = baselineEdgeStates[eid];
          return (
            e &&
            (e.hierarchy === "calle_centrica" ||
              (e.hierarchy === "corredor_estructurador" &&
                st.saturationRatio >= config.detectionThreshold * 0.82))
          );
        });

      let chosenPath = route.baselinePath;

      if (hitsCongestion || longRouteInCore) {
        const waypoints = buildWaypoints(
          route.originNodeId,
          route.mandatoryStops,
          route.destinationNodeId
        );
        const mandatorySet = new Set(waypoints);
        const newPath: string[] = [];
        const usedEdgeIds = new Set<string>();
        const usedInnerNodeIds = new Set<string>();

        for (let i = 0; i < waypoints.length - 1; i++) {
          const segStart = waypoints[i];
          const segEnd = waypoints[i + 1];
          const segment = runDijkstra(segStart, segEnd, (edge) => {
            // Blend baseline detection & iterative assigned state to keep decisions realistic & balanced
            const baseSt = baselineEdgeStates[edge.id];
            const workSt = workingEdgeStates[edge.id];
            const effectiveState =
              workSt.saturationRatio > baseSt.saturationRatio * 0.85 ? workSt : {
                ...workSt,
                saturationRatio: Number(
                  ((workSt.saturationRatio * 0.55) + (baseSt.saturationRatio * 0.45)).toFixed(3)
                ),
                isCongested: workSt.isCongested || baseSt.isCongested,
                isClosed: workSt.isClosed || baseSt.isClosed,
                travelTimeMin: Math.max(workSt.travelTimeMin, baseSt.travelTimeMin * 0.72),
              };
            const touchesMandatory =
              mandatorySet.has(edge.from) || mandatorySet.has(edge.to);
            let cost = computeDifferentiatedEdgeCost(
              edge,
              effectiveState,
              route.routeClass,
              config.detectionThreshold,
              touchesMandatory
            );
            // Anti-backtrack / anti-U-turn penalty across consecutive mandatory-stop segments
            if (usedEdgeIds.has(edge.id)) {
              cost *= 4.2;
            } else if (
              (usedInnerNodeIds.has(edge.from) && edge.from !== segStart) ||
              (usedInnerNodeIds.has(edge.to) && edge.to !== segEnd)
            ) {
              cost *= 2.4;
            }
            return cost;
          });

          if (segment.length === 0) {
            newPath.length = 0;
            break;
          }
          for (const eid of getPathEdgeIds(segment)) {
            usedEdgeIds.add(eid);
          }
          for (let k = 1; k < segment.length - 1; k++) {
            usedInnerNodeIds.add(segment[k]);
          }
          if (newPath.length === 0) {
            newPath.push(...segment);
          } else {
            newPath.push(...segment.slice(1));
          }
        }

        if (newPath.length >= 2) {
          // Guardrail: reject unrealistic mega-detours on local/intermediate routes
          const baseMetrics = measurePathMetrics(route.baselinePath, baselineEdgeStates);
          const candMetrics = measurePathMetrics(newPath, workingEdgeStates);
          const maxDistFactor =
            route.routeClass === "ruta_larga"
              ? 1.55
              : route.routeClass === "ruta_intermedia"
                ? hitsClosure
                  ? 1.72
                  : 1.45
                : hitsClosure
                  ? 1.85
                  : 1.48;

          const distRatio =
            candMetrics.distanceKm / Math.max(0.2, baseMetrics.distanceKm);
          const improvesOrAvoidsClosure =
            hitsClosure ||
            candMetrics.timeMin <= baseMetrics.timeMin * 0.98 ||
            longRouteInCore;

          if (distRatio <= maxDistFactor && improvesOrAvoidsClosure) {
            chosenPath = newPath;
          }
        }
      }

      assignedPaths.set(route.id, chosenPath);

      // Update iterative network load for load-balanced rerouting of subsequent combis
      const pceFlow = route.fleetUnitsPerHour * 1.9 * config.fleetMultiplier;
      for (const eid of getPathEdgeIds(chosenPath)) {
        optimizedVol.set(eid, (optimizedVol.get(eid) ?? 0) + pceFlow);
        optimizedRouteCounts.set(eid, (optimizedRouteCounts.get(eid) ?? 0) + 1);
      }
      refreshWorkingStates();
    }
  }

  // Final optimized edge states
  const edgeStates: Record<string, EdgeTrafficState> = config.algorithmEnabled
    ? {}
    : { ...baselineEdgeStates };

  if (config.algorithmEnabled) {
    for (const edge of PUNO_EDGES) {
      edgeStates[edge.id] = evaluateEdgeState(
        edge,
        optimizedVol.get(edge.id) ?? 0,
        activeIncidentsByEdge.get(edge.id) ?? [],
        config.rainActive,
        config.detectionThreshold,
        optimizedRouteCounts.get(edge.id) ?? 0
      );
    }
  }

  // 4. Compile per-route comparison results
  const routeResults: RouteSimulationResult[] = normalizedRoutes.map((route) => {
    const activePath = assignedPaths.get(route.id) ?? route.baselinePath;
    const origEdgeIds = getPathEdgeIds(route.baselinePath);
    const activeEdgeIds = getPathEdgeIds(activePath);
    const activeEdgeSet = new Set(activeEdgeIds);

    const wasRedirected =
      config.algorithmEnabled &&
      (route.baselinePath.length !== activePath.length ||
        route.baselinePath.some((nodeId, idx) => activePath[idx] !== nodeId));

    const origMetrics = measurePathMetrics(route.baselinePath, baselineEdgeStates);
    const activeMetrics = measurePathMetrics(activePath, edgeStates);
    const timeSavedMin = Number((origMetrics.timeMin - activeMetrics.timeMin).toFixed(1));

    const avoidedEdgeNames = Array.from(
      new Set(
        origEdgeIds
          .filter(
            (eid) =>
              !activeEdgeSet.has(eid) &&
              (baselineEdgeStates[eid]?.isCongested || baselineEdgeStates[eid]?.isClosed)
          )
          .map((eid) => EDGE_BY_ID.get(eid)?.streetName ?? eid)
      )
    );

    const activeNodeSet = new Set(activePath);
    const mandatoryStopsPreserved = route.mandatoryStops.every((stopId) =>
      activeNodeSet.has(stopId)
    );

    const { strategyLabel, explanation } = buildDecisionExplanation(
      route,
      wasRedirected,
      avoidedEdgeNames,
      activeEdgeIds,
      timeSavedMin,
      config.algorithmEnabled
    );

    const originalStreets = extractOrderedStreets(route.baselinePath);
    const activeStreets = extractOrderedStreets(activePath);
    const googleMapsOriginalUrl = buildGoogleMapsDirectionsUrl(route.baselinePath);
    const googleMapsActiveUrl = buildGoogleMapsDirectionsUrl(activePath);

    return {
      routeId: route.id,
      rtuCode: route.rtuCode,
      companyName: route.companyName,
      routeClass: route.routeClass,
      color: route.color,
      originNodeId: route.originNodeId,
      destinationNodeId: route.destinationNodeId,
      mandatoryStops: route.mandatoryStops,
      originalPath: route.baselinePath,
      activePath,
      wasRedirected,
      originalTimeMin: origMetrics.timeMin,
      activeTimeMin: activeMetrics.timeMin,
      timeSavedMin,
      originalDistanceKm: origMetrics.distanceKm,
      activeDistanceKm: activeMetrics.distanceKm,
      originalAvgSpeedKmh: origMetrics.avgSpeedKmh,
      activeAvgSpeedKmh: activeMetrics.avgSpeedKmh,
      congestedEdgesAvoided: avoidedEdgeNames,
      originalStreets,
      activeStreets,
      googleMapsOriginalUrl,
      googleMapsActiveUrl,
      mandatoryStopsPreserved,
      decisionExplanation: explanation,
      strategyLabel,
      fleetUnitsPerHour: route.fleetUnitsPerHour,
    };
  });

  // 5. Build active Congestion Detection Alerts
  const alerts: DetectionAlert[] = PUNO_EDGES.map((edge) => {
    const baseSt = baselineEdgeStates[edge.id];
    const currSt = edgeStates[edge.id];
    if (!baseSt.isCongested && !currSt.isCongested) return null;

    const edgeIncidents = activeIncidentsByEdge.get(edge.id) ?? [];
    const causeLabel =
      edgeIncidents.length > 0
        ? getCauseLabel(edgeIncidents[0].cause)
        : config.rainActive
          ? "Hora punta + Lluvia altiplánica"
          : "Saturación de vehículos menores";

    const affectedRoutes = routeResults
      .filter((r) => getPathEdgeIds(r.originalPath).includes(edge.id))
      .map((r) => r.rtuCode);

    const redirectedAway = routeResults.filter(
      (r) =>
        r.wasRedirected &&
        getPathEdgeIds(r.originalPath).includes(edge.id) &&
        !getPathEdgeIds(r.activePath).includes(edge.id)
    ).length;

    const severityLevel: DetectionAlert["severityLevel"] =
      baseSt.isClosed || baseSt.saturationRatio >= 1.0
        ? "critica"
        : baseSt.saturationRatio >= 0.85
          ? "alta"
          : "moderada";

    const actionTaken = !config.algorithmEnabled
      ? "Detectada — active el algoritmo para generar desvíos"
      : redirectedAway > 0
        ? `${redirectedAway} línea(s) desviadas — LOS ${baseSt.los} → ${currSt.los}`
        : baseSt.isClosed
          ? "Tramo cerrado — flota desviada a corredores alternos"
          : `Monitoreo activo (LOS ${currSt.los})`;

    return {
      id: `alert-${edge.id}`,
      edgeId: edge.id,
      streetName: edge.streetName,
      los: config.algorithmEnabled ? currSt.los : baseSt.los,
      saturationPct: Math.round(
        (config.algorithmEnabled ? currSt.saturationRatio : baseSt.saturationRatio) * 100
      ),
      speedKmh: config.algorithmEnabled ? currSt.currentSpeedKmh : baseSt.currentSpeedKmh,
      causeLabel,
      affectedRoutes,
      actionTaken,
      severityLevel,
    };
  })
    .filter((a): a is DetectionAlert => a !== null)
    .sort((a, b) => b.saturationPct - a.saturationPct);

  // 6. Compute Aggregate Network KPIs
  const totalRoutesCount = routeResults.length;
  const baselineAvgTravelTimeMin =
    totalRoutesCount > 0
      ? Number(
          (
            routeResults.reduce((acc, r) => acc + r.originalTimeMin, 0) /
            totalRoutesCount
          ).toFixed(1)
        )
      : 0;
  const avgTravelTimeMin =
    totalRoutesCount > 0
      ? Number(
          (
            routeResults.reduce((acc, r) => acc + r.activeTimeMin, 0) /
            totalRoutesCount
          ).toFixed(1)
        )
      : 0;

  const totalTimeSavedMinPerTrip = Number(
    Math.max(0, baselineAvgTravelTimeMin - avgTravelTimeMin).toFixed(1)
  );
  const pctTimeReduction =
    baselineAvgTravelTimeMin > 0
      ? Number(
          (
            ((baselineAvgTravelTimeMin - avgTravelTimeMin) / baselineAvgTravelTimeMin) *
            100
          ).toFixed(1)
        )
      : 0;

  const avgNetworkSpeedKmh =
    totalRoutesCount > 0
      ? Number(
          (
            routeResults.reduce((acc, r) => acc + r.activeAvgSpeedKmh, 0) /
            totalRoutesCount
          ).toFixed(1)
        )
      : 0;
  const baselineAvgSpeedKmh =
    totalRoutesCount > 0
      ? Number(
          (
            routeResults.reduce((acc, r) => acc + r.originalAvgSpeedKmh, 0) /
            totalRoutesCount
          ).toFixed(1)
        )
      : 0;

  const baselineCongestedEdgeCount = Object.values(baselineEdgeStates).filter(
    (e) => e.isCongested
  ).length;
  const congestedEdgeCount = Object.values(edgeStates).filter(
    (e) => e.isCongested
  ).length;
  const redirectedRoutesCount = routeResults.filter((r) => r.wasRedirected).length;

  // Approximate CO2 savings from reduced congestion idling (~0.045 kg CO2 per saved combi-minute)
  const totalSavedCombiMinPerHour = routeResults.reduce(
    (sum, r) => sum + Math.max(0, r.timeSavedMin) * r.fleetUnitsPerHour * config.fleetMultiplier,
    0
  );
  const estimatedCo2SavedKgPerHour = Number((totalSavedCombiMinPerHour * 0.045).toFixed(1));

  // Weighted average saturation on active corridors to determine dominant network LOS
  const allCurrentStates = Object.values(edgeStates);
  const meanSat =
    allCurrentStates.reduce((acc, e) => acc + Math.min(1.3, e.saturationRatio), 0) /
    Math.max(1, allCurrentStates.length);
  const dominantLos = classifyLos(meanSat, false);

  const metrics: NetworkMetrics = {
    avgTravelTimeMin,
    baselineAvgTravelTimeMin,
    totalTimeSavedMinPerTrip,
    pctTimeReduction,
    avgNetworkSpeedKmh,
    baselineAvgSpeedKmh,
    congestedEdgeCount,
    baselineCongestedEdgeCount,
    redirectedRoutesCount,
    totalRoutesCount,
    estimatedCo2SavedKgPerHour,
    dominantLos,
  };

  return {
    timestamp: new Date().toISOString(),
    config,
    edgeStates,
    baselineEdgeStates,
    routeResults,
    alerts,
    metrics,
  };
}
