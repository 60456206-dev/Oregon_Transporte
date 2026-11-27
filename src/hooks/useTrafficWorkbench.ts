"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PUNO_EDGES } from "@/data/punoNetwork";
import { INITIAL_COMBI_ROUTES } from "@/data/punoRoutes";
import { INITIAL_PUNO_SCHEDULE } from "@/data/punoSchedule";
import { runPunoSimulation } from "@/lib/routingEngine";
import {
  clearPersistedWorkbench,
  loadPersistedWorkbench,
  parseImportedWorkbenchJson,
  savePersistedWorkbench,
} from "@/lib/storage";
import {
  CombiRouteDefinition,
  HistoricalCalendarEvent,
  SimulationConfig,
  TrafficIncident,
} from "@/types/traffic";

function buildIncidentsFromEvent(
  event: HistoricalCalendarEvent | null
): TrafficIncident[] {
  if (!event) return [];
  return event.presetIncidents.map((preset, idx) => ({
    ...preset,
    id: `preset-${event.id}-${idx}`,
  }));
}

export function useTrafficWorkbench() {
  const defaultEvent = INITIAL_PUNO_SCHEDULE[0];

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

  useEffect(() => {
    const saved = loadPersistedWorkbench();
    if (saved) {
      if (saved.routes) setRoutes(saved.routes);
      if (saved.scheduleEvents) setScheduleEvents(saved.scheduleEvents);
      if (saved.incidents) setIncidents(saved.incidents);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    savePersistedWorkbench({ routes, scheduleEvents, incidents });
  }, [routes, scheduleEvents, incidents, hydrated]);

  const activeEvent = useMemo(
    () => scheduleEvents.find((e) => e.id === config.selectedEventId) ?? null,
    [scheduleEvents, config.selectedEventId]
  );

  const simulation = useMemo(
    () => runPunoSimulation(config, routes, incidents, activeEvent),
    [config, routes, incidents, activeEvent]
  );

  const updateConfig = useCallback((patch: Partial<SimulationConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyEventPreset = useCallback(
    (eventId: string | null) => {
      setIncidents((prevIncidents) => {
        const customIncidents = prevIncidents.filter((i) => i.isCustom);
        if (!eventId) return customIncidents;
        const ev = scheduleEvents.find((e) => e.id === eventId) ?? null;
        return [...buildIncidentsFromEvent(ev), ...customIncidents];
      });

      if (!eventId) {
        setConfig((prev) => ({
          ...prev,
          selectedEventId: null,
          dayType: "laborable",
          hour: 7.5,
          rainActive: false,
        }));
        return;
      }

      const ev = scheduleEvents.find((e) => e.id === eventId);
      if (!ev) return;

      setConfig((prev) => ({
        ...prev,
        selectedEventId: ev.id,
        hour: ev.recommendedSimHour,
        rainActive: ev.rainActive,
        dayType:
          ev.category === "feria_recurrente" ? "sabado_feria" : "laborable",
      }));
    },
    [scheduleEvents]
  );

  const quickInjectIncident = useCallback((edgeId: string, isClosed: boolean) => {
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
    setIncidents((prev) => [newInc, ...prev]);
  }, []);

  const addIncident = useCallback((inc: TrafficIncident) => {
    setIncidents((prev) => [inc, ...prev]);
  }, []);

  const toggleIncident = useCallback((id: string) => {
    setIncidents((prev) =>
      prev.map((i) => (i.id === id ? { ...i, active: !i.active } : i))
    );
  }, []);

  const deleteIncident = useCallback((id: string) => {
    setIncidents((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const addRoute = useCallback((route: CombiRouteDefinition) => {
    setRoutes((prev) => [route, ...prev]);
  }, []);

  const deleteRoute = useCallback((id: string) => {
    setRoutes((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const addScheduleEvent = useCallback((ev: HistoricalCalendarEvent) => {
    setScheduleEvents((prev) => [ev, ...prev]);
  }, []);

  const deleteScheduleEvent = useCallback((id: string) => {
    setScheduleEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const importJson = useCallback((raw: string) => {
    const res = parseImportedWorkbenchJson(raw);
    if (res.ok && res.data) {
      if (res.data.routes) setRoutes(res.data.routes);
      if (res.data.incidents) setIncidents(res.data.incidents);
      if (res.data.scheduleEvents) setScheduleEvents(res.data.scheduleEvents);
    }
    return { ok: res.ok, message: res.message };
  }, []);

  const resetAllData = useCallback(() => {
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
    clearPersistedWorkbench();
  }, [defaultEvent]);

  return {
    routes,
    scheduleEvents,
    incidents,
    config,
    simulation,
    updateConfig,
    applyEventPreset,
    quickInjectIncident,
    addIncident,
    toggleIncident,
    deleteIncident,
    addRoute,
    deleteRoute,
    addScheduleEvent,
    deleteScheduleEvent,
    importJson,
    resetAllData,
  };
}
