"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertTriangle,
  Bus,
  CloudRain,
  Compass,
  Layers,
  MapPin,
  Pause,
  Play,
  PlusCircle,
  Route,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import PunoVectorMap from "@/components/PunoVectorMap";
import { PUNO_EDGES } from "@/data/punoNetwork";
import {
  formatHour,
  getHierarchyLabel,
  getLosBadgeClasses,
  getRouteClassLabel,
  getRouteClassShort,
} from "@/lib/formatters";
import { getNodeName } from "@/lib/routingEngine";
import {
  HistoricalCalendarEvent,
  RouteClass,
  SimulationConfig,
  SimulationOutput,
  TrafficIncident,
} from "@/types/traffic";

const PunoLeafletMap = dynamic(() => import("@/components/PunoLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#071422] text-sm text-slate-400">
      Cargando cartografía real de Puno (OpenStreetMap)...
    </div>
  ),
});

interface SimulationWorkspaceProps {
  simulation: SimulationOutput;
  config: SimulationConfig;
  scheduleEvents: HistoricalCalendarEvent[];
  incidents: TrafficIncident[];
  onUpdateConfig: (patch: Partial<SimulationConfig>) => void;
  onApplyEventPreset: (eventId: string | null) => void;
  onQuickInjectIncident: (edgeId: string, isClosed: boolean) => void;
  onRemoveIncident: (incidentId: string) => void;
  onOpenDataStudio: () => void;
}

export default function SimulationWorkspace({
  simulation,
  config,
  scheduleEvents,
  incidents,
  onUpdateConfig,
  onApplyEventPreset,
  onQuickInjectIncident,
  onRemoveIncident,
  onOpenDataStudio,
}: SimulationWorkspaceProps) {
  const [mapMode, setMapMode] = useState<"vector" | "osm">("vector");
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>("rtu-12");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [showOriginalOverlay, setShowOriginalOverlay] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<"rutas" | "alertas" | "controles">("rutas");
  const [classFilter, setClassFilter] = useState<RouteClass | "all">("all");

  const selectedRoute = useMemo(
    () => simulation.routeResults.find((r) => r.routeId === selectedRouteId) ?? null,
    [simulation.routeResults, selectedRouteId]
  );

  const selectedEdgeState = useMemo(
    () => (selectedEdgeId ? simulation.edgeStates[selectedEdgeId] ?? null : null),
    [simulation.edgeStates, selectedEdgeId]
  );

  const selectedEdgeMeta = useMemo(
    () => (selectedEdgeId ? PUNO_EDGES.find((e) => e.id === selectedEdgeId) ?? null : null),
    [selectedEdgeId]
  );

  const edgeIncidents = useMemo(
    () => (selectedEdgeId ? incidents.filter((i) => i.edgeId === selectedEdgeId) : []),
    [incidents, selectedEdgeId]
  );

  const filteredRoutes = useMemo(() => {
    if (classFilter === "all") return simulation.routeResults;
    return simulation.routeResults.filter((r) => r.routeClass === classFilter);
  }, [simulation.routeResults, classFilter]);

  const { metrics } = simulation;

  return (
    <div className="flex flex-col lg:h-[calc(100vh-57px)] lg:flex-row">
      {/* Left / Main Map Stage */}
      <section className="relative flex min-h-[540px] flex-1 flex-col border-b border-[#1d314b] lg:min-h-0 lg:border-r lg:border-b-0">
        {/* Compact Operational Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d314b] bg-[#0c1726] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4">
            {/* Master Algorithm Toggle */}
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({ algorithmEnabled: !config.algorithmEnabled })
              }
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                config.algorithmEnabled
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                  : "border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {config.algorithmEnabled
                ? "Algoritmo activo (Redirección ON)"
                : "Sin optimización (Redirección OFF)"}
            </button>

            {/* Key KPI Readouts */}
            <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
              <div>
                <span className="block text-[11px] text-slate-400">Tiempo promedio</span>
                <span className="font-mono font-semibold text-slate-100">
                  {metrics.avgTravelTimeMin} min
                </span>
                {config.algorithmEnabled && metrics.totalTimeSavedMinPerTrip > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] font-semibold text-emerald-400">
                    (-{metrics.pctTimeReduction}%)
                  </span>
                )}
              </div>

              <div className="h-6 w-px bg-[#1f3450]" />

              <div>
                <span className="block text-[11px] text-slate-400">Velocidad red</span>
                <span className="font-mono font-semibold text-slate-100">
                  {metrics.avgNetworkSpeedKmh} km/h
                </span>
                {config.algorithmEnabled &&
                  metrics.avgNetworkSpeedKmh > metrics.baselineAvgSpeedKmh && (
                    <span className="ml-1.5 font-mono text-[11px] text-cyan-300">
                      vs {metrics.baselineAvgSpeedKmh}
                    </span>
                  )}
              </div>

              <div className="h-6 w-px bg-[#1f3450]" />

              <div>
                <span className="block text-[11px] text-slate-400">Tramos críticos</span>
                <span
                  className={`font-mono font-semibold ${
                    metrics.congestedEdgeCount > 4
                      ? "text-rose-400"
                      : metrics.congestedEdgeCount > 0
                        ? "text-amber-300"
                        : "text-emerald-400"
                  }`}
                >
                  {metrics.congestedEdgeCount}
                </span>
                {config.algorithmEnabled &&
                  metrics.baselineCongestedEdgeCount > metrics.congestedEdgeCount && (
                    <span className="ml-1 font-mono text-[11px] text-slate-400">
                      (de {metrics.baselineCongestedEdgeCount})
                    </span>
                  )}
              </div>

              <div className="hidden h-6 w-px bg-[#1f3450] xl:block" />

              <div className="hidden xl:block">
                <span className="block text-[11px] text-slate-400">Líneas redirigidas</span>
                <span className="font-mono font-semibold text-cyan-300">
                  {metrics.redirectedRoutesCount} / {metrics.totalRoutesCount}
                </span>
              </div>
            </div>
          </div>

          {/* Playback & Map Mode Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-[#223854] bg-[#091321] p-0.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-200 hover:bg-[#16273f]"
                title={isPlaying ? "Pausar animación" : "Reanudar animación"}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? "Pausa" : "Simular"}</span>
              </button>
              {[1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSimSpeed(spd)}
                  className={`rounded px-1.5 py-1 font-mono text-[11px] ${
                    simSpeed === spd
                      ? "bg-cyan-500/20 text-cyan-200"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-lg border border-[#223854] bg-[#091321] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMapMode("vector")}
                className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors ${
                  mapMode === "vector"
                    ? "bg-[#1a304d] font-medium text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Red Puno
              </button>
              <button
                type="button"
                onClick={() => setMapMode("osm")}
                className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors ${
                  mapMode === "osm"
                    ? "bg-[#1a304d] font-medium text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Mapa Real
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Map Canvas */}
        <div className="relative flex-1">
          {mapMode === "vector" ? (
            <PunoVectorMap
              simulation={simulation}
              selectedRouteId={selectedRouteId}
              selectedEdgeId={selectedEdgeId}
              onSelectRoute={setSelectedRouteId}
              onSelectEdge={setSelectedEdgeId}
              isPlaying={isPlaying}
              simSpeed={simSpeed}
              showOriginalOverlay={showOriginalOverlay}
            />
          ) : (
            <PunoLeafletMap
              simulation={simulation}
              selectedRouteId={selectedRouteId}
              selectedEdgeId={selectedEdgeId}
              onSelectRoute={setSelectedRouteId}
              onSelectEdge={setSelectedEdgeId}
              isPlaying={isPlaying}
              simSpeed={simSpeed}
              showOriginalOverlay={showOriginalOverlay}
            />
          )}

          {/* Selected Edge Floating Drawer for Quick Inspection & Direct Incident Injection */}
          {selectedEdgeState && selectedEdgeMeta && (
            <div className="absolute bottom-14 left-4 z-30 w-80 rounded-xl border border-[#2d486b] bg-[#0d1929]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    {selectedEdgeMeta.streetName}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {getHierarchyLabel(selectedEdgeMeta.hierarchy)} ·{" "}
                    {selectedEdgeMeta.lanes} carriles · {selectedEdgeMeta.distanceKm} km
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEdgeId(null)}
                  className="rounded p-1 text-slate-400 hover:bg-[#1a2d46] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[#1f3450] bg-[#091321] p-2.5 font-mono text-xs tabular-nums">
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Nivel</span>
                  <span
                    className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold ${getLosBadgeClasses(selectedEdgeState.los)}`}
                  >
                    LOS {selectedEdgeState.los}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Saturación</span>
                  <span className="mt-1 block font-semibold text-slate-100">
                    {Math.round(selectedEdgeState.saturationRatio * 100)}%
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Velocidad</span>
                  <span className="mt-1 block font-semibold text-slate-100">
                    {selectedEdgeState.currentSpeedKmh} km/h
                  </span>
                </div>
              </div>

              {edgeIncidents.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  {edgeIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200"
                    >
                      <span className="truncate">{inc.title}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveIncident(inc.id)}
                        className="shrink-0 text-[11px] text-rose-300 hover:underline"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onQuickInjectIncident(selectedEdgeMeta.id, false)}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
                >
                  Simular congestión
                </button>
                <button
                  type="button"
                  onClick={() => onQuickInjectIncident(selectedEdgeMeta.id, true)}
                  className="rounded-lg border border-rose-500/45 bg-rose-500/15 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
                >
                  Cerrar vía
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Right Operational Inspector Dock */}
      <aside className="flex w-full flex-col bg-[#0b1523] lg:w-[410px] xl:w-[440px]">
        {/* Quick Scenario & Time Control Header */}
        <div className="border-b border-[#1d314b] p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="scenario-select"
              className="text-xs font-semibold text-slate-200"
            >
              Escenario histórico de Puno
            </label>
            <button
              type="button"
              onClick={onOpenDataStudio}
              className="flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Insertar datos
            </button>
          </div>

          <select
            id="scenario-select"
            value={config.selectedEventId ?? "normal"}
            onChange={(e) =>
              onApplyEventPreset(e.target.value === "normal" ? null : e.target.value)
            }
            className="mt-2 w-full rounded-lg border border-[#243b59] bg-[#0f1d30] px-3 py-2 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            <option value="normal">Día laborable normal (sin evento especial)</option>
            {scheduleEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.dateRangeLabel})
              </option>
            ))}
          </select>

          {/* Hour Slider + Rain Toggle */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Hora de simulación</span>
                <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                  {formatHour(config.hour)}
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={22}
                step={0.5}
                value={config.hour}
                onChange={(e) => onUpdateConfig({ hour: Number(e.target.value) })}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-cyan-400"
              />
            </div>

            <button
              type="button"
              onClick={() => onUpdateConfig({ rainActive: !config.rainActive })}
              className={`mt-3 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                config.rainActive
                  ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                  : "border-[#243b59] bg-[#0f1d30] text-slate-400 hover:text-slate-200"
              }`}
              title="Activar lluvias altiplánicas (reduce capacidad vial en zonas de aniego)"
            >
              <CloudRain className="h-3.5 w-3.5" />
              Lluvia
            </button>
          </div>
        </div>

        {/* Sub-Navigation inside Right Dock */}
        <div className="grid grid-cols-3 border-b border-[#1d314b] bg-[#09121e] text-xs font-medium">
          <button
            type="button"
            onClick={() => setInspectorTab("rutas")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition-colors ${
              inspectorTab === "rutas"
                ? "border-cyan-400 text-cyan-200"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Bus className="h-3.5 w-3.5" />
            Combis ({simulation.routeResults.length})
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab("alertas")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition-colors ${
              inspectorTab === "alertas"
                ? "border-amber-400 text-amber-200"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Detección ({simulation.alerts.length})
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab("controles")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition-colors ${
              inspectorTab === "controles"
                ? "border-cyan-400 text-cyan-200"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Parámetros
          </button>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {inspectorTab === "rutas" && (
            <div className="space-y-3">
              {/* Filter by Route Class (Core Thesis Differentiator) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: "all", label: "Todas" },
                      { id: "ruta_larga", label: "Largas" },
                      { id: "ruta_intermedia", label: "Intermedias" },
                      { id: "ruta_corta", label: "Locales" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setClassFilter(item.id)}
                      className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                        classFilter === item.id
                          ? "bg-[#1c324e] font-medium text-white"
                          : "bg-[#0f1c2e] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={showOriginalOverlay}
                    onChange={(e) => setShowOriginalOverlay(e.target.checked)}
                    className="accent-rose-400"
                  />
                  Ver ruta original
                </label>
              </div>

              {/* Selected Route Deep Explanation Card */}
              {selectedRoute && (
                <div className="rounded-xl border border-cyan-500/35 bg-[#0f1f33] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-cyan-200">
                          {selectedRoute.rtuCode}
                        </span>
                        <span className="text-xs font-semibold text-white">
                          {selectedRoute.companyName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        {getRouteClassLabel(selectedRoute.routeClass)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        selectedRoute.wasRedirected
                          ? "bg-cyan-500/20 text-cyan-200"
                          : "bg-slate-700/60 text-slate-300"
                      }`}
                    >
                      {selectedRoute.wasRedirected ? "Redirigida" : "Ruta base"}
                    </span>
                  </div>

                  {/* Algorithmic Reasoning */}
                  <p className="mt-2.5 rounded-lg bg-[#091423] p-2.5 text-xs leading-relaxed text-slate-200">
                    {selectedRoute.decisionExplanation}
                  </p>

                  {/* Before vs After Numbers */}
                  <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                    <div className="rounded-lg border border-[#1d3350] bg-[#0a1524] p-2">
                      <span className="block font-sans text-[10px] text-slate-400">
                        Tiempo antes
                      </span>
                      <span className="font-semibold text-rose-300">
                        {selectedRoute.originalTimeMin} min
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#1d3350] bg-[#0a1524] p-2">
                      <span className="block font-sans text-[10px] text-slate-400">
                        Tiempo ahora
                      </span>
                      <span className="font-semibold text-cyan-300">
                        {selectedRoute.activeTimeMin} min
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#1d3350] bg-[#0a1524] p-2">
                      <span className="block font-sans text-[10px] text-slate-400">
                        Ahorro neto
                      </span>
                      <span
                        className={`font-semibold ${
                          selectedRoute.timeSavedMin > 0
                            ? "text-emerald-400"
                            : "text-slate-300"
                        }`}
                      >
                        {selectedRoute.timeSavedMin > 0
                          ? `-${selectedRoute.timeSavedMin} min`
                          : "0.0 min"}
                      </span>
                    </div>
                  </div>

                  {/* Mandatory Stops Preserved */}
                  <div className="mt-2.5">
                    <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                      <MapPin className="h-3 w-3 text-amber-400" />
                      Paradas obligatorias respetadas:
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200">
                        Origen: {getNodeName(selectedRoute.originNodeId)}
                      </span>
                      {selectedRoute.mandatoryStops.length > 0 ? (
                        selectedRoute.mandatoryStops.map((stopId) => (
                          <span
                            key={stopId}
                            className="rounded border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200"
                          >
                            {getNodeName(stopId)}
                          </span>
                        ))
                      ) : (
                        <span className="rounded border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-300">
                          Expresa (sin paradas céntricas)
                        </span>
                      )}
                      <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200">
                        Destino: {getNodeName(selectedRoute.destinationNodeId)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Route List */}
              <div className="space-y-2">
                {filteredRoutes.map((route) => {
                  const isActive = selectedRouteId === route.routeId;
                  return (
                    <button
                      key={route.routeId}
                      type="button"
                      onClick={() =>
                        setSelectedRouteId(isActive ? null : route.routeId)
                      }
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        isActive
                          ? "border-cyan-400/60 bg-[#12253d]"
                          : "border-[#1d314b] bg-[#0e1a2a] hover:border-[#2e4a6e]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: route.color }}
                          />
                          <span className="font-mono text-xs font-semibold text-slate-100">
                            {route.rtuCode}
                          </span>
                          <span className="rounded bg-[#182b44] px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                            {getRouteClassShort(route.routeClass)}
                          </span>
                        </div>
                        <div className="font-mono text-xs tabular-nums">
                          {route.timeSavedMin > 0 ? (
                            <span className="font-semibold text-emerald-400">
                              -{route.timeSavedMin} min
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              {route.activeTimeMin} min
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-1 truncate text-xs text-slate-300">
                        {getNodeName(route.originNodeId)} ↔{" "}
                        {getNodeName(route.destinationNodeId)}
                      </p>

                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="truncate text-cyan-300/90">
                          {route.strategyLabel}
                        </span>
                        <span className="shrink-0 font-mono text-slate-400 tabular-nums">
                          {route.activeAvgSpeedKmh} km/h
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {inspectorTab === "alertas" && (
            <div className="space-y-2.5">
              <p className="text-xs leading-relaxed text-slate-400">
                El detector BPR analiza en tiempo real los 52 tramos de Puno. Todo segmento que
                supere el umbral de saturación ({Math.round(config.detectionThreshold * 100)}%) o
                presente cierre vial dispara redirecciones diferenciadas.
              </p>

              {simulation.alerts.length === 0 ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                  Flujo fluido en toda la red vial de Puno para el horario seleccionado. Sube la
                  hora punta, selecciona un evento histórico o haz clic en cualquier calle para
                  inyectar congestión.
                </div>
              ) : (
                simulation.alerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => setSelectedEdgeId(alert.edgeId)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      selectedEdgeId === alert.edgeId
                        ? "border-amber-400/70 bg-[#1c2638]"
                        : "border-[#1f334d] bg-[#0e1a2b] hover:border-[#314f75]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100">
                        {alert.streetName}
                      </span>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${getLosBadgeClasses(alert.los)}`}
                      >
                        LOS {alert.los} · {alert.saturationPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-300">{alert.causeLabel}</p>
                    <p className="mt-1 text-[11px] text-slate-300">{alert.actionTaken}</p>
                    {alert.affectedRoutes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {alert.affectedRoutes.map((code) => (
                          <span
                            key={code}
                            className="rounded bg-[#172840] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                          >
                            {code}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {inspectorTab === "controles" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#1d314b] bg-[#0e1a2b] p-3.5">
                <span className="text-xs font-semibold text-slate-200">
                  Tipo de jornada
                </span>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-xs">
                  {(
                    [
                      { id: "laborable", label: "Laborable" },
                      { id: "sabado_feria", label: "Sábado Feria" },
                      { id: "domingo", label: "Domingo" },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onUpdateConfig({ dayType: d.id })}
                      className={`rounded-lg border py-1.5 font-medium transition-colors ${
                        config.dayType === d.id
                          ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                          : "border-[#223854] bg-[#091321] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#1d314b] bg-[#0e1a2b] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">
                    Densidad de combis y colectivos
                  </span>
                  <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                    {Math.round(config.fleetMultiplier * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.1}
                  value={config.fleetMultiplier}
                  onChange={(e) =>
                    onUpdateConfig({ fleetMultiplier: Number(e.target.value) })
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-cyan-400"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Simula variaciones en sobreoferta de vehículos M2 e informalidad (~15% histórico).
                </p>
              </div>

              <div className="rounded-xl border border-[#1d314b] bg-[#0e1a2b] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">
                    Umbral de detección de congestión
                  </span>
                  <span className="font-mono font-semibold text-amber-300 tabular-nums">
                    {Math.round(config.detectionThreshold * 100)}% V/C
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={0.95}
                  step={0.02}
                  value={config.detectionThreshold}
                  onChange={(e) =>
                    onUpdateConfig({ detectionThreshold: Number(e.target.value) })
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-amber-400"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Cuando la relación Volumen/Capacidad supera este umbral, el motor recalcula rutas
                  alternas.
                </p>
              </div>

              {/* Impact Summary Box */}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-emerald-200">
                  <Activity className="h-4 w-4" />
                  Impacto ambiental y operativo estimado
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-3 font-mono tabular-nums">
                  <div>
                    <span className="block font-sans text-[11px] text-emerald-200/70">
                      CO₂ evitado / hora
                    </span>
                    <span className="text-sm font-semibold text-emerald-300">
                      {metrics.estimatedCo2SavedKgPerHour} kg
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[11px] text-emerald-200/70">
                      LOS dominante red
                    </span>
                    <span className="text-sm font-semibold text-emerald-300">
                      Nivel {metrics.dominantLos}
                    </span>
                  </div>
                </div>
              </div>

              {/* Active Incidents Quick Overview */}
              <div className="rounded-xl border border-[#1d314b] bg-[#0e1a2b] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Route className="h-3.5 w-3.5 text-amber-400" />
                    Incidentes activos ({incidents.filter((i) => i.active).length})
                  </span>
                  <button
                    type="button"
                    onClick={onOpenDataStudio}
                    className="text-xs text-cyan-300 hover:underline"
                  >
                    Gestionar todos
                  </button>
                </div>
                <div className="mt-2 space-y-1.5">
                  {incidents.filter((i) => i.active).length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Sin bloqueos manuales activos. Haz clic en una calle del mapa para simular
                      uno.
                    </p>
                  ) : (
                    incidents
                      .filter((i) => i.active)
                      .map((inc) => (
                        <div
                          key={inc.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#091321] px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="truncate text-slate-200">{inc.title}</span>
                          <button
                            type="button"
                            onClick={() => onRemoveIncident(inc.id)}
                            className="shrink-0 text-rose-400 hover:underline"
                          >
                            Eliminar
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
