"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Database,
  Map,
  Presentation,
  Radio,
} from "lucide-react";
import DataStudioView from "@/components/DataStudioView";
import PresentationDeckView from "@/components/PresentationDeckView";
import ScheduleView from "@/components/ScheduleView";
import SimulationWorkspace from "@/components/SimulationWorkspace";
import { PUNO_EDGES } from "@/data/punoNetwork";
import { INITIAL_COMBI_ROUTES } from "@/data/punoRoutes";
import { INITIAL_PUNO_SCHEDULE } from "@/data/punoSchedule";
import { APP_BRAND } from "@/lib/brand";
import { runPunoSimulation } from "@/lib/routingEngine";
import {
  CombiRouteDefinition,
  HistoricalCalendarEvent,
  SimulationConfig,
  TrafficIncident,
} from "@/types/traffic";

type WorkspaceTab = "simulacion" | "cronograma" | "datos" | "presentacion";

const STORAGE_KEY = "puno_traffic_workbench_v1";

function buildIncidentsFromEvent(event: HistoricalCalendarEvent | null): TrafficIncident[] {
  if (!event) return [];
  return event.presetIncidents.map((preset, idx) => ({
    ...preset,
    id: `preset-${event.id}-${idx}`,
  }));
}

export default function TrafficAppShell() {
  const defaultEvent = INITIAL_PUNO_SCHEDULE[0]; // Feria Sabatina (most recognizable Puno bottleneck)

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("simulacion");
  const [routes, setRoutes] = useState<CombiRouteDefinition[]>(INITIAL_COMBI_ROUTES);
  const [scheduleEvents, setScheduleEvents] =
    useState<HistoricalCalendarEvent[]>(INITIAL_PUNO_SCHEDULE);
  const [incidents, setIncidents] = useState<TrafficIncident[]>(() =>
    buildIncidentsFromEvent(defaultEvent)
  );
  const [config, setConfig] = useState<SimulationConfig>({
    hour: defaultEvent.recommendedSimHour,
    dayType: "sabado_feria",
    selectedEventId: defaultEvent.id,
    rainActive: defaultEvent.rainActive,
    fleetMultiplier: 1.0,
    detectionThreshold: 0.78,
    algorithmEnabled: true,
  });
  const [hydrated, setHydrated] = useState(false);

  // Restore saved user custom data from localStorage after mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          routes?: CombiRouteDefinition[];
          scheduleEvents?: HistoricalCalendarEvent[];
          incidents?: TrafficIncident[];
        };
        if (Array.isArray(parsed.routes) && parsed.routes.length > 0) {
          setRoutes(parsed.routes);
        }
        if (Array.isArray(parsed.scheduleEvents) && parsed.scheduleEvents.length > 0) {
          setScheduleEvents(parsed.scheduleEvents);
        }
        if (Array.isArray(parsed.incidents)) {
          setIncidents(parsed.incidents);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ routes, scheduleEvents, incidents })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [routes, scheduleEvents, incidents, hydrated]);

  const activeEvent = useMemo(
    () => scheduleEvents.find((e) => e.id === config.selectedEventId) ?? null,
    [scheduleEvents, config.selectedEventId]
  );

  // Core deterministic simulation run whenever parameters, routes, or incidents change
  const simulation = useMemo(
    () => runPunoSimulation(config, routes, incidents, activeEvent),
    [config, routes, incidents, activeEvent]
  );

  const handleUpdateConfig = (patch: Partial<SimulationConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyEventPreset = (eventId: string | null) => {
    const customIncidents = incidents.filter((i) => i.isCustom);
    if (!eventId) {
      setIncidents(customIncidents);
      setConfig((prev) => ({
        ...prev,
        selectedEventId: null,
        dayType: "laborable",
        hour: 7.5,
        rainActive: false,
      }));
      return;
    }

    const ev = scheduleEvents.find((e) => e.id === eventId) ?? null;
    if (!ev) return;

    const presetIncs = buildIncidentsFromEvent(ev);
    setIncidents([...presetIncs, ...customIncidents]);
    setConfig((prev) => ({
      ...prev,
      selectedEventId: ev.id,
      hour: ev.recommendedSimHour,
      rainActive: ev.rainActive,
      dayType:
        ev.category === "feria_recurrente" ? "sabado_feria" : "laborable",
    }));
  };

  const handleSimulateFromSchedule = (eventId: string) => {
    handleApplyEventPreset(eventId);
    setActiveTab("simulacion");
  };

  const handleQuickInjectIncident = (edgeId: string, isClosed: boolean) => {
    const edge = PUNO_EDGES.find((e) => e.id === edgeId);
    const newInc: TrafficIncident = {
      id: `inc-map-${Date.now()}`,
      edgeId,
      title: isClosed
        ? `Cierre manual en ${edge?.streetName ?? edgeId}`
        : `Congestión inyectada en ${edge?.streetName ?? edgeId}`,
      cause: isClosed ? "bloqueo_total" : "hora_punta_combi",
      severity: isClosed ? 1.0 : 0.9,
      isClosed,
      startHour: 5,
      endHour: 23,
      active: true,
      isCustom: true,
    };
    setIncidents((prev) => [...prev, newInc]);
  };

  const handleImportJson = (raw: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(raw) as {
        routes?: CombiRouteDefinition[];
        incidents?: TrafficIncident[];
        scheduleEvents?: HistoricalCalendarEvent[];
      };
      if (Array.isArray(parsed.routes) && parsed.routes.length > 0) {
        setRoutes(parsed.routes);
      }
      if (Array.isArray(parsed.incidents)) {
        setIncidents(parsed.incidents);
      }
      if (Array.isArray(parsed.scheduleEvents) && parsed.scheduleEvents.length > 0) {
        setScheduleEvents(parsed.scheduleEvents);
      }
      return { ok: true, message: "Dataset importado y aplicado correctamente." };
    } catch {
      return {
        ok: false,
        message: "El archivo JSON no tiene un formato válido.",
      };
    }
  };

  const handleResetAllData = () => {
    setRoutes(INITIAL_COMBI_ROUTES);
    setScheduleEvents(INITIAL_PUNO_SCHEDULE);
    setIncidents(buildIncidentsFromEvent(defaultEvent));
    setConfig({
      hour: defaultEvent.recommendedSimHour,
      dayType: "sabado_feria",
      selectedEventId: defaultEvent.id,
      rainActive: defaultEvent.rainActive,
      fleetMultiplier: 1.0,
      detectionThreshold: 0.78,
      algorithmEnabled: true,
    });
    localStorage.removeItem(STORAGE_KEY);
  };

  const navItems: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "simulacion", label: "Simulación vial", icon: Map },
    { id: "cronograma", label: "Cronograma Puno", icon: CalendarDays },
    { id: "datos", label: "Ingresar datos", icon: Database },
    { id: "presentacion", label: "Presentación", icon: Presentation },
  ];

  return (
    <div className="min-h-screen bg-[#08121e] text-[#eef4fa]">
      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-40 flex h-[57px] items-center justify-between gap-4 border-b border-[#1d314b] bg-[#091423]/95 px-4 backdrop-blur-md">
        {/* Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <Radio className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">
                {APP_BRAND.workingName}
              </span>
              {APP_BRAND.isNamePending && (
                <span className="hidden rounded border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-200 sm:inline">
                  {APP_BRAND.pendingTag}
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-slate-400 md:block">
              {APP_BRAND.city} · {APP_BRAND.elevation}
            </p>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <nav className="flex items-center gap-1" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#152842] text-cyan-200 ring-1 ring-cyan-400/35"
                    : "text-slate-400 hover:bg-[#101e31] hover:text-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Status Pill */}
        <div className="hidden items-center gap-2 font-mono text-[11px] text-slate-300 xl:flex tabular-nums">
          <span
            className={`h-2 w-2 rounded-full ${
              simulation.metrics.congestedEdgeCount > 0
                ? "bg-amber-400"
                : "bg-emerald-400"
            }`}
          />
          <span>
            {simulation.metrics.redirectedRoutesCount} desvíos activos
          </span>
        </div>
      </header>

      {/* Main Active Workspace */}
      <main>
        {activeTab === "simulacion" && (
          <SimulationWorkspace
            simulation={simulation}
            config={config}
            scheduleEvents={scheduleEvents}
            incidents={incidents}
            onUpdateConfig={handleUpdateConfig}
            onApplyEventPreset={handleApplyEventPreset}
            onQuickInjectIncident={handleQuickInjectIncident}
            onRemoveIncident={(id) =>
              setIncidents((prev) => prev.filter((i) => i.id !== id))
            }
            onOpenDataStudio={() => setActiveTab("datos")}
          />
        )}

        {activeTab === "cronograma" && (
          <ScheduleView
            events={scheduleEvents}
            onSimulateEvent={handleSimulateFromSchedule}
          />
        )}

        {activeTab === "datos" && (
          <DataStudioView
            routes={routes}
            incidents={incidents}
            scheduleEvents={scheduleEvents}
            onAddIncident={(inc) => setIncidents((prev) => [inc, ...prev])}
            onToggleIncident={(id) =>
              setIncidents((prev) =>
                prev.map((i) => (i.id === id ? { ...i, active: !i.active } : i))
              )
            }
            onDeleteIncident={(id) =>
              setIncidents((prev) => prev.filter((i) => i.id !== id))
            }
            onAddRoute={(r) => setRoutes((prev) => [r, ...prev])}
            onDeleteRoute={(id) =>
              setRoutes((prev) => prev.filter((r) => r.id !== id))
            }
            onAddScheduleEvent={(ev) =>
              setScheduleEvents((prev) => [ev, ...prev])
            }
            onDeleteScheduleEvent={(id) =>
              setScheduleEvents((prev) => prev.filter((e) => e.id !== id))
            }
            onResetAllData={handleResetAllData}
            onImportJson={handleImportJson}
            onGoToSimulation={() => setActiveTab("simulacion")}
          />
        )}

        {activeTab === "presentacion" && (
          <PresentationDeckView
            simulation={simulation}
            onJumpToSimulation={() => setActiveTab("simulacion")}
          />
        )}
      </main>
    </div>
  );
}
