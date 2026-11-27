export type RoadHierarchy =
  | "arterial_periferica"
  | "corredor_estructurador"
  | "via_colectora"
  | "calle_centrica";

export type NodeZone =
  | "norte"
  | "universitario"
  | "centro_historico"
  | "comercial"
  | "riberena"
  | "periferia_oeste"
  | "sur";

export type LevelOfService = "A" | "B" | "C" | "D" | "E" | "F";

export type RouteClass = "ruta_larga" | "ruta_intermedia" | "ruta_corta";

export type IncidentCause =
  | "feria_mercado"
  | "festividad_pasacalle"
  | "lluvia_aniego"
  | "hora_punta_combi"
  | "obra_vial"
  | "bloqueo_total";

export interface RoadNode {
  id: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
  zone: NodeZone;
  isMajorStop: boolean;
  landmarkType:
    | "terminal"
    | "mercado"
    | "universidad"
    | "hospital"
    | "plaza"
    | "barrio"
    | "interseccion";
  description: string;
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  streetName: string;
  hierarchy: RoadHierarchy;
  lanes: number;
  capacityVehPerHour: number;
  freeFlowSpeedKmh: number;
  distanceKm: number;
  baseDemandFactor: number; // Relative baseline load (0.25 - 0.85)
  rainVulnerability: number; // 0.0 - 0.45 capacity loss during rain
  bidirectional: boolean;
  geometry: [number, number][]; // Real WGS84 road-following polyline [lat, lng][] from OSM
  osmStreets: string[]; // Real OpenStreetMap street names traversed in this segment
}

export interface CombiRouteDefinition {
  id: string;
  rtuCode: string;
  companyName: string;
  routeLabel: string;
  routeClass: RouteClass;
  color: string;
  originNodeId: string;
  destinationNodeId: string;
  mandatoryStops: string[]; // Ordered intermediate nodes the combi MUST serve
  baselinePath: string[]; // Traditional congested path taken without algorithm
  fleetUnitsPerHour: number;
  vehicleType: "Combi M2" | "Colectivo Urbano" | "Minibús Urbano";
  notes: string;
  isCustom?: boolean;
}

export interface TrafficIncident {
  id: string;
  edgeId: string;
  title: string;
  cause: IncidentCause;
  severity: number; // 0.2 to 1.0 (1.0 = closed / severe bottleneck)
  isClosed: boolean;
  startHour: number; // 0-23
  endHour: number; // 1-24
  active: boolean;
  isCustom?: boolean;
}

export interface HistoricalCalendarEvent {
  id: string;
  month: number; // 1-12
  dateRangeLabel: string;
  title: string;
  category: "festividad" | "feria_recurrente" | "academico" | "climatico" | "civico";
  demandMultiplier: number; // e.g., 1.25 to 2.15
  peakHours: string;
  recommendedSimHour: number;
  rainActive: boolean;
  affectedCorridors: string[];
  presetIncidents: Omit<TrafficIncident, "id">[];
  impactSummary: string;
  historicalBasis: string;
  isCustom?: boolean;
}

export interface EdgeTrafficState {
  edgeId: string;
  streetName: string;
  hierarchy: RoadHierarchy;
  volumeVehPerHour: number;
  effectiveCapacity: number;
  saturationRatio: number; // V / C
  currentSpeedKmh: number;
  freeFlowSpeedKmh: number;
  travelTimeMin: number;
  freeFlowTimeMin: number;
  delayMin: number;
  los: LevelOfService;
  isCongested: boolean;
  isClosed: boolean;
  activeIncidentTitles: string[];
  activeRouteCount: number;
}

export interface RouteSimulationResult {
  routeId: string;
  rtuCode: string;
  companyName: string;
  routeClass: RouteClass;
  color: string;
  originNodeId: string;
  destinationNodeId: string;
  mandatoryStops: string[];
  originalPath: string[];
  activePath: string[];
  wasRedirected: boolean;
  originalTimeMin: number;
  activeTimeMin: number;
  timeSavedMin: number;
  originalDistanceKm: number;
  activeDistanceKm: number;
  originalAvgSpeedKmh: number;
  activeAvgSpeedKmh: number;
  congestedEdgesAvoided: string[];
  originalStreets: string[];
  activeStreets: string[];
  googleMapsOriginalUrl: string;
  googleMapsActiveUrl: string;
  mandatoryStopsPreserved: boolean;
  decisionExplanation: string;
  strategyLabel: string;
  fleetUnitsPerHour: number;
}

export interface DetectionAlert {
  id: string;
  edgeId: string;
  streetName: string;
  los: LevelOfService;
  saturationPct: number;
  speedKmh: number;
  causeLabel: string;
  affectedRoutes: string[];
  actionTaken: string;
  severityLevel: "critica" | "alta" | "moderada";
}

export interface SimulationConfig {
  hour: number; // 5 to 22 (supports half-hours like 7.5)
  dayType: "laborable" | "sabado_feria" | "domingo";
  selectedEventId: string | null;
  rainActive: boolean;
  fleetMultiplier: number; // 0.6 to 1.8
  detectionThreshold: number; // 0.65 to 0.95
  algorithmEnabled: boolean;
}

export interface NetworkMetrics {
  avgTravelTimeMin: number;
  baselineAvgTravelTimeMin: number;
  totalTimeSavedMinPerTrip: number;
  pctTimeReduction: number;
  avgNetworkSpeedKmh: number;
  baselineAvgSpeedKmh: number;
  congestedEdgeCount: number;
  baselineCongestedEdgeCount: number;
  redirectedRoutesCount: number;
  totalRoutesCount: number;
  estimatedCo2SavedKgPerHour: number;
  dominantLos: LevelOfService;
}

export interface SimulationOutput {
  timestamp: string;
  config: SimulationConfig;
  edgeStates: Record<string, EdgeTrafficState>;
  baselineEdgeStates: Record<string, EdgeTrafficState>;
  routeResults: RouteSimulationResult[];
  alerts: DetectionAlert[];
  metrics: NetworkMetrics;
}
