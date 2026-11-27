"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bus,
  CalendarPlus,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { PUNO_EDGES, PUNO_NODES } from "@/data/punoNetwork";
import { MONTH_NAMES_ES } from "@/data/punoSchedule";
import { getRouteClassLabel } from "@/lib/formatters";
import { computeGeometricBaselinePath, getNodeName } from "@/lib/routingEngine";
import {
  CombiRouteDefinition,
  HistoricalCalendarEvent,
  IncidentCause,
  RouteClass,
  TrafficIncident,
} from "@/types/traffic";

interface DataStudioViewProps {
  routes: CombiRouteDefinition[];
  incidents: TrafficIncident[];
  scheduleEvents: HistoricalCalendarEvent[];
  onAddIncident: (incident: TrafficIncident) => void;
  onToggleIncident: (id: string) => void;
  onDeleteIncident: (id: string) => void;
  onAddRoute: (route: CombiRouteDefinition) => void;
  onDeleteRoute: (id: string) => void;
  onAddScheduleEvent: (ev: HistoricalCalendarEvent) => void;
  onDeleteScheduleEvent: (id: string) => void;
  onResetAllData: () => void;
  onImportJson: (raw: string) => { ok: boolean; message: string };
  onGoToSimulation: () => void;
}

const CUSTOM_COLORS = ["#38bdf8", "#f59e0b", "#c084fc", "#34d399", "#fb7185", "#818cf8"];

export default function DataStudioView({
  routes,
  incidents,
  scheduleEvents,
  onAddIncident,
  onToggleIncident,
  onDeleteIncident,
  onAddRoute,
  onDeleteRoute,
  onAddScheduleEvent,
  onDeleteScheduleEvent,
  onResetAllData,
  onImportJson,
  onGoToSimulation,
}: DataStudioViewProps) {
  const [subTab, setSubTab] = useState<"incidentes" | "combis" | "fechas">("incidentes");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Incident form state
  const [incEdgeId, setIncEdgeId] = useState("e_soln_hosp");
  const [incTitle, setIncTitle] = useState("");
  const [incCause, setIncCause] = useState<IncidentCause>("feria_mercado");
  const [incSeverity, setIncSeverity] = useState(0.88);
  const [incClosed, setIncClosed] = useState(false);
  const [incStartHour, setIncStartHour] = useState(7);
  const [incEndHour, setIncEndHour] = useState(19);

  // Combi route form state
  const [rtuCode, setRtuCode] = useState("RTU-28");
  const [companyName, setCompanyName] = useState("");
  const [routeClass, setRouteClass] = useState<RouteClass>("ruta_larga");
  const [vehicleType, setVehicleType] =
    useState<CombiRouteDefinition["vehicleType"]>("Combi M2");
  const [originNodeId, setOriginNodeId] = useState("alto_puno");
  const [destinationNodeId, setDestinationNodeId] = useState("salcedo_tepro");
  const [mandatoryStops, setMandatoryStops] = useState<string[]>(["una_puno"]);
  const [fleetUnitsPerHour, setFleetUnitsPerHour] = useState(55);

  // Calendar event form state
  const [evtTitle, setEvtTitle] = useState("");
  const [evtMonth, setEvtMonth] = useState(11);
  const [evtDateLabel, setEvtDateLabel] = useState("15 de Noviembre");
  const [evtCategory, setEvtCategory] =
    useState<HistoricalCalendarEvent["category"]>("festividad");
  const [evtMultiplier, setEvtMultiplier] = useState(1.65);
  const [evtPeakHours, setEvtPeakHours] = useState("08:00 – 18:00");
  const [evtSimHour, setEvtSimHour] = useState(11);
  const [evtRain, setEvtRain] = useState(false);
  const [evtEdgeId, setEvtEdgeId] = useState("e_union_bolivar");
  const [evtSummary, setEvtSummary] = useState("");

  const flash = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleSubmitIncident = (e: React.FormEvent) => {
    e.preventDefault();
    const edge = PUNO_EDGES.find((ed) => ed.id === incEdgeId);
    const title =
      incTitle.trim() ||
      `${incClosed ? "Cierre vial" : "Congestión registrada"} en ${edge?.streetName ?? incEdgeId}`;

    onAddIncident({
      id: `inc-custom-${Date.now()}`,
      edgeId: incEdgeId,
      title,
      cause: incCause,
      severity: incClosed ? 1.0 : incSeverity,
      isClosed: incClosed,
      startHour: incStartHour,
      endHour: Math.max(incStartHour + 1, incEndHour),
      active: true,
      isCustom: true,
    });
    setIncTitle("");
    flash(`Incidente registrado en ${edge?.streetName ?? incEdgeId}. Ya está activo en la simulación.`);
  };

  const toggleStop = (nodeId: string) => {
    if (nodeId === originNodeId || nodeId === destinationNodeId) return;
    setMandatoryStops((prev) =>
      prev.includes(nodeId) ? prev.filter((s) => s !== nodeId) : [...prev, nodeId]
    );
  };

  const handleSubmitRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (originNodeId === destinationNodeId) {
      flash("El origen y destino de la combi deben ser distintos.");
      return;
    }

    const cleanStops = mandatoryStops.filter(
      (s) => s !== originNodeId && s !== destinationNodeId
    );
    const baselinePath = computeGeometricBaselinePath(
      originNodeId,
      cleanStops,
      destinationNodeId
    );
    const color = CUSTOM_COLORS[routes.length % CUSTOM_COLORS.length];

    onAddRoute({
      id: `rtu-custom-${Date.now()}`,
      rtuCode: rtuCode.trim().toUpperCase() || `RTU-${routes.length + 20}`,
      companyName: companyName.trim() || "E.T. Urbana Personalizada Puno",
      routeLabel: `${getNodeName(originNodeId)} ↔ ${getNodeName(destinationNodeId)}`,
      routeClass,
      color,
      originNodeId,
      destinationNodeId,
      mandatoryStops: cleanStops,
      baselinePath,
      fleetUnitsPerHour,
      vehicleType,
      notes: "Ruta insertada manualmente desde el módulo de datos.",
      isCustom: true,
    });

    setRtuCode(`RTU-${routes.length + 22}`);
    setCompanyName("");
    flash("Nueva línea de combi agregada a la red y calculada por el algoritmo.");
  };

  const handleSubmitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim()) {
      flash("Ingresa el nombre del evento o fecha especial.");
      return;
    }
    const edge = PUNO_EDGES.find((ed) => ed.id === evtEdgeId);

    onAddScheduleEvent({
      id: `evt-custom-${Date.now()}`,
      month: evtMonth,
      dateRangeLabel: evtDateLabel.trim() || MONTH_NAMES_ES[evtMonth],
      title: evtTitle.trim(),
      category: evtCategory,
      demandMultiplier: evtMultiplier,
      peakHours: evtPeakHours.trim() || "08:00 – 19:00",
      recommendedSimHour: evtSimHour,
      rainActive: evtRain,
      affectedCorridors: [edge?.streetName ?? "Centro Histórico"],
      presetIncidents: [
        {
          edgeId: evtEdgeId,
          title: `Congestión por ${evtTitle.trim()}`,
          cause: evtCategory === "feria_recurrente" ? "feria_mercado" : "festividad_pasacalle",
          severity: evtMultiplier >= 1.75 ? 0.96 : 0.85,
          isClosed: evtMultiplier >= 1.85,
          startHour: Math.max(5, Math.floor(evtSimHour - 3)),
          endHour: Math.min(22, Math.ceil(evtSimHour + 5)),
          active: true,
        },
      ],
      impactSummary:
        evtSummary.trim() ||
        "Evento personalizado registrado para evaluar desvíos de combis en la ciudad de Puno.",
      historicalBasis: "Dato insertado manualmente por el operador.",
      isCustom: true,
    });

    setEvtTitle("");
    setEvtSummary("");
    flash("Fecha agregada al cronograma histórico de Puno.");
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        city: "Puno, Perú",
        routes,
        incidents,
        scheduleEvents,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "datos-trafico-puno.json";
    a.click();
    URL.revokeObjectURL(url);
    flash("Dataset exportado como datos-trafico-puno.json.");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result ?? ""));
      flash(res.message);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const majorStopNodes = PUNO_NODES.filter((n) => n.isMajorStop);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header + Import/Export Tools */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1d314b] pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Ingresar datos y configurar flota de Puno
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-300">
            Inserta nuevos bloqueos, congestiones en tiempo real, rutas de combis con paradas
            obligatorias específicas o fechas especiales. Cada cambio se refleja al instante en el
            simulador y se guarda en tu navegador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 rounded-lg border border-[#243b59] bg-[#0e1a2b] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#16273f]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar JSON
          </button>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#243b59] bg-[#0e1a2b] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#16273f]">
            <Upload className="h-3.5 w-3.5" />
            Importar JSON
            <input
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              onResetAllData();
              flash("Datos restaurados a la línea base histórica de Puno.");
            }}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar base
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-3 text-xs font-medium text-cyan-100">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={onGoToSimulation}
            className="shrink-0 rounded-md bg-cyan-400 px-3 py-1 font-semibold text-[#061321] hover:bg-cyan-300"
          >
            Ver en el mapa
          </button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab("incidentes")}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            subTab === "incidentes"
              ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
              : "border-[#1d314b] bg-[#0d1929] text-slate-400 hover:text-slate-200"
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
          Registrar congestión o cierre ({incidents.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab("combis")}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            subTab === "combis"
              ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
              : "border-[#1d314b] bg-[#0d1929] text-slate-400 hover:text-slate-200"
          }`}
        >
          <Bus className="h-4 w-4" />
          Agregar combi y paradas ({routes.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab("fechas")}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            subTab === "fechas"
              ? "border-purple-400/50 bg-purple-500/15 text-purple-200"
              : "border-[#1d314b] bg-[#0d1929] text-slate-400 hover:text-slate-200"
          }`}
        >
          <CalendarPlus className="h-4 w-4" />
          Agregar fecha al cronograma ({scheduleEvents.length})
        </button>
      </div>

      {/* TAB 1: INCIDENTS */}
      {subTab === "incidentes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmitIncident}
            className="space-y-4 rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-white">
              Nuevo evento de congestión vial
            </h2>

            <div>
              <label className="block text-xs text-slate-300">Tramo vial de Puno</label>
              <select
                value={incEdgeId}
                onChange={(e) => setIncEdgeId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
              >
                {PUNO_EDGES.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.streetName} ({getNodeName(edge.from)} ↔ {getNodeName(edge.to)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300">Descripción del incidente</label>
              <input
                type="text"
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="Ej. Bloqueo por desfile escolar o aniego en Av. El Sol"
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Causa</label>
                <select
                  value={incCause}
                  onChange={(e) => setIncCause(e.target.value as IncidentCause)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="feria_mercado">Feria / Mercado</option>
                  <option value="festividad_pasacalle">Festividad / Pasacalle</option>
                  <option value="lluvia_aniego">Lluvia / Aniego</option>
                  <option value="hora_punta_combi">Saturación combis</option>
                  <option value="obra_vial">Obra vial</option>
                  <option value="bloqueo_total">Bloqueo total</option>
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-rose-200">
                  <input
                    type="checkbox"
                    checked={incClosed}
                    onChange={(e) => setIncClosed(e.target.checked)}
                    className="accent-rose-500"
                  />
                  Cierre total de la vía
                </label>
              </div>
            </div>

            {!incClosed && (
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Severidad de congestión</span>
                  <span className="font-mono font-semibold text-amber-300">
                    {Math.round(incSeverity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={0.98}
                  step={0.04}
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(Number(e.target.value))}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Hora inicio</label>
                <input
                  type="number"
                  min={5}
                  max={21}
                  value={incStartHour}
                  onChange={(e) => setIncStartHour(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 font-mono text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Hora fin</label>
                <input
                  type="number"
                  min={6}
                  max={23}
                  value={incEndHour}
                  onChange={(e) => setIncEndHour(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 font-mono text-xs text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-semibold text-[#0a1421] hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              Registrar congestión en el simulador
            </button>
          </form>

          <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-white">
              Incidentes y bloqueos registrados ({incidents.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {incidents.length === 0 ? (
                <p className="rounded-lg border border-[#1a2f4a] bg-[#091321] p-4 text-xs text-slate-400">
                  No hay incidentes cargados. Agrega uno desde el formulario o carga un escenario en
                  la pestaña de Simulación.
                </p>
              ) : (
                incidents.map((inc) => {
                  const edge = PUNO_EDGES.find((e) => e.id === inc.edgeId);
                  return (
                    <div
                      key={inc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1f3450] bg-[#091321] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              inc.isClosed
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            {inc.isClosed
                              ? "CERRADA"
                              : `SEV ${Math.round(inc.severity * 100)}%`}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-100">
                            {inc.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {edge?.streetName ?? inc.edgeId} · {inc.startHour}:00 – {inc.endHour}:00
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleIncident(inc.id)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                            inc.active
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                              : "border-slate-700 bg-slate-800 text-slate-400"
                          }`}
                        >
                          {inc.active ? "Activo" : "Inactivo"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteIncident(inc.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                          aria-label="Eliminar incidente"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMBI ROUTES */}
      {subTab === "combis" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmitRoute}
            className="space-y-4 rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-white">
              Insertar ruta de vehículo menor (combi / colectivo)
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Código RTU</label>
                <input
                  type="text"
                  value={rtuCode}
                  onChange={(e) => setRtuCode(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 font-mono text-xs text-slate-100"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-slate-300">Empresa / Línea</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ej. E.T. Turismo Altiplano S.A."
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">
                  Perfil de recorrido (Algoritmo)
                </label>
                <select
                  value={routeClass}
                  onChange={(e) => setRouteClass(e.target.value as RouteClass)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="ruta_larga">Ruta Larga (prioriza Costanera / Circunv.)</option>
                  <option value="ruta_intermedia">Ruta Intermedia (corredores alternos)</option>
                  <option value="ruta_corta">Ruta Corta (mantiene paradas locales)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300">Tipo de unidad</label>
                <select
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(e.target.value as CombiRouteDefinition["vehicleType"])
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="Combi M2">Combi M2</option>
                  <option value="Colectivo Urbano">Colectivo Urbano</option>
                  <option value="Minibús Urbano">Minibús Urbano</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Paradero origen</label>
                <select
                  value={originNodeId}
                  onChange={(e) => setOriginNodeId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  {PUNO_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300">Paradero destino</label>
                <select
                  value={destinationNodeId}
                  onChange={(e) => setDestinationNodeId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  {PUNO_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300">
                Paradas obligatorias intermedias (clic para activar/quitar)
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {majorStopNodes.map((node) => {
                  const disabled =
                    node.id === originNodeId || node.id === destinationNodeId;
                  const active = mandatoryStops.includes(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleStop(node.id)}
                      className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                        disabled
                          ? "cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-600"
                          : active
                            ? "border-amber-400/60 bg-amber-500/20 font-medium text-amber-200"
                            : "border-[#223854] bg-[#091321] text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {node.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Frecuencia de flota</span>
                <span className="font-mono font-semibold text-cyan-300">
                  {fleetUnitsPerHour} unidades / hora
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={110}
                step={5}
                value={fleetUnitsPerHour}
                onChange={(e) => setFleetUnitsPerHour(Number(e.target.value))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-cyan-400"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-[#061321] hover:bg-cyan-300"
            >
              <Plus className="h-4 w-4" />
              Agregar combi a la simulación
            </button>
          </form>

          <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-white">
              Flota urbana configurada ({routes.length} líneas)
            </h2>
            <div className="mt-3 space-y-2.5">
              {routes.map((route) => (
                <div
                  key={route.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[#1f3450] bg-[#091321] p-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: route.color }}
                      />
                      <span className="font-mono text-xs font-semibold text-white">
                        {route.rtuCode}
                      </span>
                      <span className="text-xs font-medium text-slate-200">
                        {route.companyName}
                      </span>
                      <span className="rounded bg-[#172840] px-1.5 py-0.5 text-[10px] text-cyan-200">
                        {getRouteClassLabel(route.routeClass)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">
                      {getNodeName(route.originNodeId)} ↔ {getNodeName(route.destinationNodeId)} ·{" "}
                      <span className="font-mono">{route.fleetUnitsPerHour} u/h</span>
                    </p>
                    <p className="mt-1 text-[11px] text-amber-200/90">
                      Paradas obligatorias:{" "}
                      {route.mandatoryStops.length > 0
                        ? route.mandatoryStops.map(getNodeName).join(", ")
                        : "Ninguna (desvío periférico completo habilitado)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRoute(route.id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label="Eliminar ruta"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCHEDULE DATES */}
      {subTab === "fechas" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmitEvent}
            className="space-y-4 rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-white">
              Agregar nueva fecha al cronograma de Puno
            </h2>

            <div>
              <label className="block text-xs text-slate-300">Nombre de la fecha o evento</label>
              <input
                type="text"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                placeholder="Ej. Paro de transportistas o Feria Agropecuaria Salcedo"
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Mes</label>
                <select
                  value={evtMonth}
                  onChange={(e) => setEvtMonth(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  {MONTH_NAMES_ES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300">Etiqueta de fechas</label>
                <input
                  type="text"
                  value={evtDateLabel}
                  onChange={(e) => setEvtDateLabel(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Categoría</label>
                <select
                  value={evtCategory}
                  onChange={(e) =>
                    setEvtCategory(e.target.value as HistoricalCalendarEvent["category"])
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="festividad">Festividad / Pasacalle</option>
                  <option value="feria_recurrente">Feria comercial</option>
                  <option value="academico">Escolar / UNA Puno</option>
                  <option value="civico">Cívico / Desfiles</option>
                  <option value="climatico">Climático / Lluvias</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300">Horario pico</label>
                <input
                  type="text"
                  value={evtPeakHours}
                  onChange={(e) => setEvtPeakHours(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 font-mono text-xs text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300">Tramo principal afectado</label>
              <select
                value={evtEdgeId}
                onChange={(e) => setEvtEdgeId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100"
              >
                {PUNO_EDGES.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.streetName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Multiplicador</span>
                  <span className="font-mono font-semibold text-amber-300">
                    {evtMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1.15}
                  max={2.2}
                  step={0.05}
                  value={evtMultiplier}
                  onChange={(e) => setEvtMultiplier(Number(e.target.value))}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-sky-200">
                  <input
                    type="checkbox"
                    checked={evtRain}
                    onChange={(e) => setEvtRain(e.target.checked)}
                    className="accent-sky-400"
                  />
                  Incluir lluvia altiplánica
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300">Hora sugerida de simulación</label>
              <input
                type="number"
                min={6}
                max={21}
                value={evtSimHour}
                onChange={(e) => setEvtSimHour(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 font-mono text-xs text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300">Observación de impacto</label>
              <textarea
                rows={2}
                value={evtSummary}
                onChange={(e) => setEvtSummary(e.target.value)}
                placeholder="Describe qué vías se bloquean y qué combis requieren desvío..."
                className="mt-1.5 w-full rounded-lg border border-[#243b59] bg-[#091321] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-400 px-4 py-2.5 text-xs font-semibold text-[#0c0a1f] hover:bg-purple-300"
            >
              <Plus className="h-4 w-4" />
              Guardar fecha en el cronograma
            </button>
          </form>

          <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-white">
              Fechas cargadas en el cronograma ({scheduleEvents.length})
            </h2>
            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {scheduleEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#1f3450] bg-[#091321] p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-amber-300">
                        {ev.demandMultiplier.toFixed(2)}x
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {ev.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {ev.dateRangeLabel} · Pico {ev.peakHours}
                    </p>
                  </div>
                  {ev.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteScheduleEvent(ev.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                      aria-label="Eliminar fecha personalizada"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
