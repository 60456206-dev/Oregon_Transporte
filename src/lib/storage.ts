import {
  CombiRouteDefinition,
  HistoricalCalendarEvent,
  TrafficIncident,
} from "@/types/traffic";

export const WORKBENCH_STORAGE_KEY = "puno_traffic_workbench_v2";

export interface PersistedWorkbenchData {
  routes: CombiRouteDefinition[];
  scheduleEvents: HistoricalCalendarEvent[];
  incidents: TrafficIncident[];
}

function isValidRoute(item: unknown): item is CombiRouteDefinition {
  if (!item || typeof item !== "object") return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.rtuCode === "string" &&
    typeof r.originNodeId === "string" &&
    typeof r.destinationNodeId === "string" &&
    Array.isArray(r.mandatoryStops)
  );
}

function isValidIncident(item: unknown): item is TrafficIncident {
  if (!item || typeof item !== "object") return false;
  const i = item as Record<string, unknown>;
  return (
    typeof i.id === "string" &&
    typeof i.edgeId === "string" &&
    typeof i.title === "string" &&
    typeof i.severity === "number"
  );
}

function isValidEvent(item: unknown): item is HistoricalCalendarEvent {
  if (!item || typeof item !== "object") return false;
  const e = item as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.title === "string" &&
    typeof e.demandMultiplier === "number"
  );
}

export function loadPersistedWorkbench(): Partial<PersistedWorkbenchData> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WORKBENCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Partial<PersistedWorkbenchData> = {};

    if (Array.isArray(parsed.routes)) {
      const validRoutes = parsed.routes.filter(isValidRoute);
      if (validRoutes.length > 0) result.routes = validRoutes;
    }
    if (Array.isArray(parsed.scheduleEvents)) {
      const validEvents = parsed.scheduleEvents.filter(isValidEvent);
      if (validEvents.length > 0) result.scheduleEvents = validEvents;
    }
    if (Array.isArray(parsed.incidents)) {
      result.incidents = parsed.incidents.filter(isValidIncident);
    }

    return result;
  } catch {
    return null;
  }
}

export function savePersistedWorkbench(data: PersistedWorkbenchData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORKBENCH_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore browser quota or private-mode errors gracefully
  }
}

export function clearPersistedWorkbench(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WORKBENCH_STORAGE_KEY);
  } catch {
    // Ignore storage access error
  }
}

export function parseImportedWorkbenchJson(raw: string): {
  ok: boolean;
  message: string;
  data?: Partial<PersistedWorkbenchData>;
} {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const data: Partial<PersistedWorkbenchData> = {};

    if (Array.isArray(parsed.routes)) {
      const validRoutes = parsed.routes.filter(isValidRoute);
      if (validRoutes.length > 0) data.routes = validRoutes;
    }
    if (Array.isArray(parsed.incidents)) {
      data.incidents = parsed.incidents.filter(isValidIncident);
    }
    if (Array.isArray(parsed.scheduleEvents)) {
      const validEvents = parsed.scheduleEvents.filter(isValidEvent);
      if (validEvents.length > 0) data.scheduleEvents = validEvents;
    }

    if (!data.routes && !data.incidents && !data.scheduleEvents) {
      return {
        ok: false,
        message: "El archivo JSON no contiene rutas, incidentes ni fechas válidas.",
      };
    }

    return {
      ok: true,
      message: "Dataset validado e importado correctamente.",
      data,
    };
  } catch {
    return {
      ok: false,
      message: "El archivo JSON tiene errores de sintaxis.",
    };
  }
}
