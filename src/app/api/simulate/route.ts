import { NextResponse } from "next/server";
import { INITIAL_COMBI_ROUTES } from "@/data/punoRoutes";
import { INITIAL_PUNO_SCHEDULE } from "@/data/punoSchedule";
import { PUNO_EDGES, PUNO_NODES } from "@/data/punoNetwork";
import { runPunoSimulation } from "@/lib/routingEngine";
import {
  CombiRouteDefinition,
  HistoricalCalendarEvent,
  SimulationConfig,
  TrafficIncident,
} from "@/types/traffic";

export async function GET() {
  const defaultEvent = INITIAL_PUNO_SCHEDULE[0]; // Feria Sabatina
  const config: SimulationConfig = {
    hour: defaultEvent.recommendedSimHour,
    dayType: "sabado_feria",
    selectedEventId: defaultEvent.id,
    rainActive: defaultEvent.rainActive,
    fleetMultiplier: 1.0,
    detectionThreshold: 0.78,
    algorithmEnabled: true,
  };

  const incidents: TrafficIncident[] = defaultEvent.presetIncidents.map((p, idx) => ({
    ...p,
    id: `preset-${idx}`,
  }));

  const simulation = runPunoSimulation(config, INITIAL_COMBI_ROUTES, incidents, defaultEvent);

  return NextResponse.json({
    city: "Puno, Perú",
    nodesCount: PUNO_NODES.length,
    edgesCount: PUNO_EDGES.length,
    routesCount: INITIAL_COMBI_ROUTES.length,
    scheduleCount: INITIAL_PUNO_SCHEDULE.length,
    sampleSimulation: simulation,
  });
}

interface SimulatePayload {
  config?: SimulationConfig;
  routes?: CombiRouteDefinition[];
  incidents?: TrafficIncident[];
  activeEvent?: HistoricalCalendarEvent | null;
}

function isValidConfig(cfg: unknown): cfg is SimulationConfig {
  if (!cfg || typeof cfg !== "object") return false;
  const c = cfg as Record<string, unknown>;
  return (
    typeof c.hour === "number" &&
    c.hour >= 0 &&
    c.hour <= 24 &&
    typeof c.fleetMultiplier === "number" &&
    typeof c.detectionThreshold === "number" &&
    typeof c.algorithmEnabled === "boolean"
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SimulatePayload;
    if (!isValidConfig(body?.config)) {
      return NextResponse.json(
        {
          error:
            "Configuración inválida. Se requieren hour (0-24), fleetMultiplier, detectionThreshold y algorithmEnabled.",
        },
        { status: 400 }
      );
    }

    const routes =
      Array.isArray(body.routes) && body.routes.length > 0
        ? body.routes
        : INITIAL_COMBI_ROUTES;
    const incidents = Array.isArray(body.incidents) ? body.incidents : [];
    const activeEvent =
      body.activeEvent ??
      INITIAL_PUNO_SCHEDULE.find((e) => e.id === body.config?.selectedEventId) ??
      null;

    const output = runPunoSimulation(body.config, routes, incidents, activeEvent);
    return NextResponse.json(output);
  } catch (err) {
    return NextResponse.json(
      {
        error: "No se pudo procesar la simulación vial.",
        details: err instanceof Error ? err.message : "Error desconocido",
      },
      { status: 400 }
    );
  }
}
