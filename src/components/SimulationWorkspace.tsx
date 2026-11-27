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
  Pause,
  Play,
  PlusCircle,
  Route,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import PunoVectorMap from "@/components/PunoVectorMap";
import EdgeInspectorCard from "@/components/simulation/EdgeInspectorCard";
import RouteDecisionCard from "@/components/simulation/RouteDecisionCard";
import { PUNO_EDGES } from "@/data/punoNetwork";
import {
  formatHour,
  getLosBadgeClasses,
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
    <div className="flex h-full w-full items-center justify-center bg-[#0c0c0e] text-xs text-zinc-400">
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
  const [mapMode, setMapMode] = useState<"vector" | "osm">("osm");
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
    <div className="flex flex-col lg:h-[calc(100vh-60px)] lg:flex-row">
      {/* Main Cartographic Stage */}
      <section className="relative flex min-h-[540px] flex-1 flex-col border-b border-white/[0.07] lg:min-h-0 lg:border-r lg:border-b-0">
        {/* Clean Monochrome Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0e0e10] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4">
            {/* Master Algorithm Toggle — Matte Monochrome Pill */}
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({ algorithmEnabled: !config.algorithmEnabled })
              }
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                config.algorithmEnabled
                  ? "border-transparent bg-[#f4f4f5] text-[#09090b] hover:bg-white"
                  : "border-[#bd4f57]/40 bg-[#bd4f57]/15 text-[#e69ca1] hover:bg-[#bd4f57]/25"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {config.algorithmEnabled
                ? "Redirección activa"
                : "Sin optimización"}
            </button>

            {/* Quiet Numeric KPI Strip */}
            <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
              <div>
                <span className="block text-[10px] text-zinc-500">Tiempo medio</span>
                <span className="font-mono font-semibold text-zinc-100">
                  {metrics.avgTravelTimeMin} min
                </span>
                {config.algorithmEnabled && metrics.totalTimeSavedMinPerTrip > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] font-medium text-[#8cc4a6]">
                    -{metrics.pctTimeReduction}%
                  </span>
                )}
              </div>

              <div className="h-6 w-px bg-white/[0.08]" />

              <div>
                <span className="block text-[10px] text-zinc-500">Velocidad red</span>
                <span className="font-mono font-semibold text-zinc-100">
                  {metrics.avgNetworkSpeedKmh} km/h
                </span>
                {config.algorithmEnabled &&
                  metrics.avgNetworkSpeedKmh > metrics.baselineAvgSpeedKmh && (
                    <span className="ml-1.5 font-mono text-[11px] text-zinc-500">
                      antes {metrics.baselineAvgSpeedKmh}
                    </span>
                  )}
              </div>

              <div className="h-6 w-px bg-white/[0.08]" />

              <div>
                <span className="block text-[10px] text-zinc-500">Tramos críticos</span>
                <span
                  className={`font-mono font-semibold ${
                    metrics.congestedEdgeCount > 4
                      ? "text-[#e3868d]"
                      : metrics.congestedEdgeCount > 0
                        ? "text-[#deb578]"
                        : "text-[#8cc4a6]"
                  }`}
                >
                  {metrics.congestedEdgeCount}
                </span>
                {config.algorithmEnabled &&
                  metrics.baselineCongestedEdgeCount > metrics.congestedEdgeCount && (
                    <span className="ml-1 font-mono text-[11px] text-zinc-500">
                      de {metrics.baselineCongestedEdgeCount}
                    </span>
                  )}
              </div>

              <div className="hidden h-6 w-px bg-white/[0.08] xl:block" />

              <div className="hidden xl:block">
                <span className="block text-[10px] text-zinc-500">Líneas redirigidas</span>
                <span className="font-mono font-semibold text-zinc-100">
                  {metrics.redirectedRoutesCount} / {metrics.totalRoutesCount}
                </span>
              </div>
            </div>
          </div>

          {/* Playback & Map Substrate Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full border border-white/[0.08] bg-[#141417] p-0.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-zinc-200 transition-colors hover:bg-white/[0.08]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? "Pausa" : "Simular"}</span>
              </button>
              {[1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSimSpeed(spd)}
                  className={`rounded-full px-2 py-1 font-mono text-[11px] transition-colors ${
                    simSpeed === spd
                      ? "bg-[#26262c] font-medium text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-full border border-white/[0.08] bg-[#141417] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMapMode("osm")}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
                  mapMode === "osm"
                    ? "bg-[#26262c] font-medium text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Mapa Real
              </button>
              <button
                type="button"
                onClick={() => setMapMode("vector")}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
                  mapMode === "vector"
                    ? "bg-[#26262c] font-medium text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Red Vectorial
              </button>
            </div>
          </div>
        </div>

        {/* Map Canvas */}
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

          {selectedEdgeState && selectedEdgeMeta && (
            <EdgeInspectorCard
              edgeMeta={selectedEdgeMeta}
              edgeState={selectedEdgeState}
              edgeIncidents={edgeIncidents}
              onClose={() => setSelectedEdgeId(null)}
              onInjectIncident={onQuickInjectIncident}
              onRemoveIncident={onRemoveIncident}
            />
          )}
        </div>
      </section>

      {/* Right Matte Graphite Inspector */}
      <aside className="flex w-full flex-col bg-[#111113] lg:w-[410px] xl:w-[435px]">
        {/* Scenario & Time Control Header */}
        <div className="border-b border-white/[0.07] p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="scenario-select"
              className="text-xs font-semibold text-zinc-200"
            >
              Escenario histórico de Puno
            </label>
            <button
              type="button"
              onClick={onOpenDataStudio}
              className="flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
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
            className="mt-2.5 w-full rounded-xl border border-white/[0.1] bg-[#18181c] px-3 py-2 text-xs font-medium text-zinc-100 focus:border-white/[0.25] focus:outline-none"
          >
            <option value="normal">Día laborable normal (sin evento especial)</option>
            {scheduleEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.dateRangeLabel})
              </option>
            ))}
          </select>

          <div className="mt-3.5 flex items-center justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Hora simulada</span>
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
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
                className="mt-1.5 h-1 w-full cursor-pointer rounded-full"
              />
            </div>

            <button
              type="button"
              onClick={() => onUpdateConfig({ rainActive: !config.rainActive })}
              className={`mt-3 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                config.rainActive
                  ? "border-[#739cc7]/45 bg-[#739cc7]/15 text-[#b7d1eb]"
                  : "border-white/[0.08] bg-[#18181c] text-zinc-400 hover:text-zinc-200"
              }`}
              title="Activar lluvias altiplánicas (reduce capacidad vial)"
            >
              <CloudRain className="h-3.5 w-3.5" />
              Lluvia
            </button>
          </div>
        </div>

        {/* Segmented Sub-Navigation */}
        <div className="border-b border-white/[0.07] bg-[#0d0d0f] px-4 py-2">
          <div className="grid grid-cols-3 rounded-xl bg-[#16161a] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setInspectorTab("rutas")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
                inspectorTab === "rutas"
                  ? "bg-[#25252b] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              Combis ({simulation.routeResults.length})
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab("alertas")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
                inspectorTab === "alertas"
                  ? "bg-[#25252b] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Alertas ({simulation.alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab("controles")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
                inspectorTab === "controles"
                  ? "bg-[#25252b] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Ajustes
            </button>
          </div>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {inspectorTab === "rutas" && (
            <div className="space-y-3">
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
                      className={`rounded-full px-3 py-1 text-xs transition-colors ${
                        classFilter === item.id
                          ? "bg-[#f4f4f5] font-medium text-[#09090b]"
                          : "bg-[#18181c] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400">
                  <input
                    type="checkbox"
                    checked={showOriginalOverlay}
                    onChange={(e) => setShowOriginalOverlay(e.target.checked)}
                  />
                  Ver original
                </label>
              </div>

              {selectedRoute && <RouteDecisionCard route={selectedRoute} />}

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
                      className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                        isActive
                          ? "border-white/[0.22] bg-[#1a1a1f]"
                          : "border-white/[0.06] bg-[#141417] hover:border-white/[0.12] hover:bg-[#17171b]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: route.color }}
                          />
                          <span className="font-mono text-xs font-semibold text-zinc-100">
                            {route.rtuCode}
                          </span>
                          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                            {getRouteClassShort(route.routeClass)}
                          </span>
                        </div>
                        <div className="font-mono text-xs tabular-nums">
                          {route.timeSavedMin > 0 ? (
                            <span className="font-semibold text-[#8cc4a6]">
                              -{route.timeSavedMin} min
                            </span>
                          ) : (
                            <span className="text-zinc-400">
                              {route.activeTimeMin} min
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-1.5 truncate text-xs text-zinc-300">
                        {getNodeName(route.originNodeId)} ↔{" "}
                        {getNodeName(route.destinationNodeId)}
                      </p>

                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="truncate text-[#9ab8d8]">
                          {route.strategyLabel}
                        </span>
                        <span className="shrink-0 font-mono text-zinc-500 tabular-nums">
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
              <p className="text-xs leading-relaxed text-zinc-400">
                El motor BPR evalúa los {PUNO_EDGES.length} tramos viales reales de Puno. Al superar{" "}
                <span className="font-mono text-zinc-200">
                  {Math.round(config.detectionThreshold * 100)}%
                </span>{" "}
                de saturación o detectar un cierre, dispara redirecciones diferenciadas.
              </p>

              {simulation.alerts.length === 0 ? (
                <div className="rounded-2xl border border-[#4d8f6e]/30 bg-[#4d8f6e]/10 p-4 text-xs text-[#9dceb3]">
                  Flujo fluido en toda la red de Puno para el horario actual. Cambia el escenario o
                  haz clic en cualquier avenida del mapa para simular congestión.
                </div>
              ) : (
                simulation.alerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => setSelectedEdgeId(alert.edgeId)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                      selectedEdgeId === alert.edgeId
                        ? "border-white/[0.22] bg-[#1a1a1f]"
                        : "border-white/[0.06] bg-[#141417] hover:border-white/[0.12]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-100">
                        {alert.streetName}
                      </span>
                      <span
                        className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${getLosBadgeClasses(alert.los)}`}
                      >
                        LOS {alert.los} · {alert.saturationPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#deb578]">{alert.causeLabel}</p>
                    <p className="mt-1 text-[11px] text-zinc-400">{alert.actionTaken}</p>
                    {alert.affectedRoutes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {alert.affectedRoutes.map((code) => (
                          <span
                            key={code}
                            className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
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
              <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-4">
                <span className="text-xs font-semibold text-zinc-200">
                  Tipo de jornada
                </span>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-xs">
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
                      className={`rounded-xl border py-1.5 font-medium transition-colors ${
                        config.dayType === d.id
                          ? "border-transparent bg-[#f4f4f5] text-[#09090b]"
                          : "border-white/[0.07] bg-[#0e0e10] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">
                    Densidad de combis y colectivos
                  </span>
                  <span className="font-mono font-semibold text-zinc-100 tabular-nums">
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
                  className="mt-2.5 h-1 w-full cursor-pointer"
                />
                <p className="mt-2 text-[11px] text-zinc-500">
                  Ajusta sobreoferta de camionetas M2 e informalidad urbana (~15% histórico).
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">
                    Umbral de detección de congestión
                  </span>
                  <span className="font-mono font-semibold text-zinc-100 tabular-nums">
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
                  className="mt-2.5 h-1 w-full cursor-pointer"
                />
                <p className="mt-2 text-[11px] text-zinc-500">
                  Relación Volumen/Capacidad a partir de la cual se recalculan rutas alternas.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#141417] p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-zinc-200">
                  <Activity className="h-4 w-4 text-[#8cc4a6]" />
                  Impacto ambiental y operativo estimado
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 font-mono tabular-nums">
                  <div className="rounded-xl bg-[#0e0e10] p-2.5">
                    <span className="block font-sans text-[11px] text-zinc-500">
                      CO₂ evitado / hora
                    </span>
                    <span className="mt-0.5 block text-sm font-semibold text-[#8cc4a6]">
                      {metrics.estimatedCo2SavedKgPerHour} kg
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#0e0e10] p-2.5">
                    <span className="block font-sans text-[11px] text-zinc-500">
                      LOS dominante red
                    </span>
                    <span className="mt-0.5 block text-sm font-semibold text-zinc-100">
                      Nivel {metrics.dominantLos}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    <Route className="h-3.5 w-3.5 text-zinc-400" />
                    Incidentes activos ({incidents.filter((i) => i.active).length})
                  </span>
                  <button
                    type="button"
                    onClick={onOpenDataStudio}
                    className="text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    Gestionar
                  </button>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {incidents.filter((i) => i.active).length === 0 ? (
                    <p className="text-[11px] text-zinc-500">
                      Sin bloqueos activos. Haz clic en una vía del mapa para inyectar uno.
                    </p>
                  ) : (
                    incidents
                      .filter((i) => i.active)
                      .map((inc) => (
                        <div
                          key={inc.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#0e0e10] px-3 py-2 text-[11px]"
                        >
                          <span className="truncate text-zinc-300">{inc.title}</span>
                          <button
                            type="button"
                            onClick={() => onRemoveIncident(inc.id)}
                            className="shrink-0 text-[#e3868d] hover:underline"
                          >
                            Quitar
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
