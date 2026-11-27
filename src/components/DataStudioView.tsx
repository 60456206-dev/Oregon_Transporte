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

const CUSTOM_COLORS = ["#739cc7", "#c89452", "#a194ba", "#5d9976", "#bd6b70", "#8fa0b5"];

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
  const inputClass =
    "mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0d0d0f] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-white/[0.25] focus:outline-none";

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header + Import/Export */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Ingresar datos y configurar flota de Puno
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Inserta congestiones, bloqueos, nuevas líneas de combis con sus paradas obligatorias o
            fechas especiales. Cada registro actualiza el simulador al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#141417] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#1e1e23]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar JSON
          </button>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#141417] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#1e1e23]">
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
            className="flex items-center gap-1.5 rounded-full border border-[#bd4f57]/35 bg-[#bd4f57]/12 px-3.5 py-2 text-xs font-medium text-[#e5989e] transition-colors hover:bg-[#bd4f57]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar base
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.14] bg-[#18181c] px-4 py-3 text-xs font-medium text-zinc-100">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={onGoToSimulation}
            className="shrink-0 rounded-full bg-[#f4f4f5] px-3.5 py-1.5 font-semibold text-[#09090b] hover:bg-white"
          >
            Ver en el mapa
          </button>
        </div>
      )}

      {/* Pill Sub-Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-white/[0.08] bg-[#121214] p-1">
        <button
          type="button"
          onClick={() => setSubTab("incidentes")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors ${
            subTab === "incidentes"
              ? "bg-[#f4f4f5] text-[#09090b]"
              : "text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Congestión o cierre ({incidents.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab("combis")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors ${
            subTab === "combis"
              ? "bg-[#f4f4f5] text-[#09090b]"
              : "text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Bus className="h-3.5 w-3.5" />
          Combis y paradas ({routes.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab("fechas")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors ${
            subTab === "fechas"
              ? "bg-[#f4f4f5] text-[#09090b]"
              : "text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <CalendarPlus className="h-3.5 w-3.5" />
          Fechas del cronograma ({scheduleEvents.length})
        </button>
      </div>

      {/* TAB 1: INCIDENTS */}
      {subTab === "incidentes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmitIncident}
            className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-zinc-100">
              Nuevo evento de congestión vial
            </h2>

            <div>
              <label className="block text-xs text-zinc-400">Tramo vial de Puno</label>
              <select
                value={incEdgeId}
                onChange={(e) => setIncEdgeId(e.target.value)}
                className={inputClass}
              >
                {PUNO_EDGES.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.streetName} ({getNodeName(edge.from)} ↔ {getNodeName(edge.to)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400">Descripción del incidente</label>
              <input
                type="text"
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="Ej. Bloqueo por desfile escolar o aniego en Av. El Sol"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Causa</label>
                <select
                  value={incCause}
                  onChange={(e) => setIncCause(e.target.value as IncidentCause)}
                  className={inputClass}
                >
                  <option value="feria_mercado">Feria / Mercado</option>
                  <option value="festividad_pasacalle">Festividad / Pasacalle</option>
                  <option value="lluvia_aniego">Lluvia / Aniego</option>
                  <option value="hora_punta_combi">Saturación combis</option>
                  <option value="obra_vial">Obra vial</option>
                  <option value="bloqueo_total">Bloqueo total</option>
                </select>
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={incClosed}
                    onChange={(e) => setIncClosed(e.target.checked)}
                  />
                  Cierre total de la vía
                </label>
              </div>
            </div>

            {!incClosed && (
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Severidad de congestión</span>
                  <span className="font-mono font-semibold text-zinc-100">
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
                  className="mt-2 h-1 w-full cursor-pointer"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Hora inicio</label>
                <input
                  type="number"
                  min={5}
                  max={21}
                  value={incStartHour}
                  onChange={(e) => setIncStartHour(Number(e.target.value))}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Hora fin</label>
                <input
                  type="number"
                  min={6}
                  max={23}
                  value={incEndHour}
                  onChange={(e) => setIncEndHour(Number(e.target.value))}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Registrar congestión en el simulador
            </button>
          </form>

          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-zinc-100">
              Incidentes y bloqueos registrados ({incidents.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {incidents.length === 0 ? (
                <p className="rounded-xl border border-white/[0.06] bg-[#0e0e10] p-4 text-xs text-zinc-500">
                  No hay incidentes cargados. Agrega uno desde el formulario o carga un escenario en
                  la pestaña de Simulación.
                </p>
              ) : (
                incidents.map((inc) => {
                  const edge = PUNO_EDGES.find((e) => e.id === inc.edgeId);
                  return (
                    <div
                      key={inc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0e0e10] p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              inc.isClosed
                                ? "bg-[#bd4f57]/18 text-[#e5989e]"
                                : "bg-[#c2924e]/18 text-[#e0b77c]"
                            }`}
                          >
                            {inc.isClosed
                              ? "CERRADA"
                              : `SEV ${Math.round(inc.severity * 100)}%`}
                          </span>
                          <span className="truncate text-xs font-semibold text-zinc-100">
                            {inc.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {edge?.streetName ?? inc.edgeId} · {inc.startHour}:00 – {inc.endHour}:00
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleIncident(inc.id)}
                          className={`rounded-full border px-3 py-1 text-[11px] font-medium ${
                            inc.active
                              ? "border-[#4d8f6e]/35 bg-[#4d8f6e]/15 text-[#8cc4a6]"
                              : "border-white/[0.08] bg-[#18181c] text-zinc-500"
                          }`}
                        >
                          {inc.active ? "Activo" : "Inactivo"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteIncident(inc.id)}
                          className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-[#bd4f57]/15 hover:text-[#e5989e]"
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
            className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-zinc-100">
              Insertar ruta de vehículo menor (combi / colectivo)
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Código RTU</label>
                <input
                  type="text"
                  value={rtuCode}
                  onChange={(e) => setRtuCode(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-zinc-400">Empresa / Línea</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ej. E.T. Turismo Altiplano S.A."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Perfil de recorrido</label>
                <select
                  value={routeClass}
                  onChange={(e) => setRouteClass(e.target.value as RouteClass)}
                  className={inputClass}
                >
                  <option value="ruta_larga">Ruta Larga (prioriza Costanera / Circunv.)</option>
                  <option value="ruta_intermedia">Ruta Intermedia (corredores alternos)</option>
                  <option value="ruta_corta">Ruta Corta (mantiene paradas locales)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Tipo de unidad</label>
                <select
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(e.target.value as CombiRouteDefinition["vehicleType"])
                  }
                  className={inputClass}
                >
                  <option value="Combi M2">Combi M2</option>
                  <option value="Colectivo Urbano">Colectivo Urbano</option>
                  <option value="Minibús Urbano">Minibús Urbano</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Paradero origen</label>
                <select
                  value={originNodeId}
                  onChange={(e) => setOriginNodeId(e.target.value)}
                  className={inputClass}
                >
                  {PUNO_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Paradero destino</label>
                <select
                  value={destinationNodeId}
                  onChange={(e) => setDestinationNodeId(e.target.value)}
                  className={inputClass}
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
              <label className="block text-xs text-zinc-400">
                Paradas obligatorias intermedias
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
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                        disabled
                          ? "cursor-not-allowed border-white/[0.04] bg-[#0e0e10] text-zinc-600"
                          : active
                            ? "border-[#c89452]/40 bg-[#c89452]/18 font-medium text-[#e4be86]"
                            : "border-white/[0.08] bg-[#18181c] text-zinc-300 hover:border-white/[0.2]"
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
                <span className="text-zinc-400">Frecuencia de flota</span>
                <span className="font-mono font-semibold text-zinc-100">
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
                className="mt-2 h-1 w-full cursor-pointer"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Agregar combi a la simulación
            </button>
          </form>

          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-zinc-100">
              Flota urbana configurada ({routes.length} líneas)
            </h2>
            <div className="mt-4 space-y-2.5">
              {routes.map((route) => (
                <div
                  key={route.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0e0e10] p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: route.color }}
                      />
                      <span className="font-mono text-xs font-semibold text-zinc-100">
                        {route.rtuCode}
                      </span>
                      <span className="text-xs font-medium text-zinc-300">
                        {route.companyName}
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-zinc-400">
                        {getRouteClassLabel(route.routeClass)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-zinc-400">
                      {getNodeName(route.originNodeId)} ↔ {getNodeName(route.destinationNodeId)} ·{" "}
                      <span className="font-mono text-zinc-300">{route.fleetUnitsPerHour} u/h</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#deb578]">
                      Paradas obligatorias:{" "}
                      {route.mandatoryStops.length > 0
                        ? route.mandatoryStops.map(getNodeName).join(", ")
                        : "Ninguna (desvío periférico completo)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRoute(route.id)}
                    className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-[#bd4f57]/15 hover:text-[#e5989e]"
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
            className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-zinc-100">
              Agregar fecha al cronograma de Puno
            </h2>

            <div>
              <label className="block text-xs text-zinc-400">Nombre de la fecha o evento</label>
              <input
                type="text"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                placeholder="Ej. Paro de transportistas o Feria Agropecuaria Salcedo"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Mes</label>
                <select
                  value={evtMonth}
                  onChange={(e) => setEvtMonth(Number(e.target.value))}
                  className={inputClass}
                >
                  {MONTH_NAMES_ES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Etiqueta de fechas</label>
                <input
                  type="text"
                  value={evtDateLabel}
                  onChange={(e) => setEvtDateLabel(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400">Categoría</label>
                <select
                  value={evtCategory}
                  onChange={(e) =>
                    setEvtCategory(e.target.value as HistoricalCalendarEvent["category"])
                  }
                  className={inputClass}
                >
                  <option value="festividad">Festividad / Pasacalle</option>
                  <option value="feria_recurrente">Feria comercial</option>
                  <option value="academico">Escolar / UNA Puno</option>
                  <option value="civico">Cívico / Desfiles</option>
                  <option value="climatico">Climático / Lluvias</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Horario pico</label>
                <input
                  type="text"
                  value={evtPeakHours}
                  onChange={(e) => setEvtPeakHours(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400">Tramo principal afectado</label>
              <select
                value={evtEdgeId}
                onChange={(e) => setEvtEdgeId(e.target.value)}
                className={inputClass}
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
                  <span className="text-zinc-400">Multiplicador</span>
                  <span className="font-mono font-semibold text-zinc-100">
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
                  className="mt-2 h-1 w-full cursor-pointer"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={evtRain}
                    onChange={(e) => setEvtRain(e.target.checked)}
                  />
                  Incluir lluvia altiplánica
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400">Hora sugerida de simulación</label>
              <input
                type="number"
                min={6}
                max={21}
                value={evtSimHour}
                onChange={(e) => setEvtSimHour(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400">Observación de impacto</label>
              <textarea
                rows={2}
                value={evtSummary}
                onChange={(e) => setEvtSummary(e.target.value)}
                placeholder="Describe qué vías se bloquean y qué combis requieren desvío..."
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Guardar fecha en el cronograma
            </button>
          </form>

          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-zinc-100">
              Fechas cargadas en el cronograma ({scheduleEvents.length})
            </h2>
            <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {scheduleEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0e0e10] p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#deb578]">
                        {ev.demandMultiplier.toFixed(2)}x
                      </span>
                      <span className="truncate text-xs font-semibold text-zinc-100">
                        {ev.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {ev.dateRangeLabel} · Pico {ev.peakHours}
                    </p>
                  </div>
                  {ev.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteScheduleEvent(ev.id)}
                      className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-[#bd4f57]/15 hover:text-[#e5989e]"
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
