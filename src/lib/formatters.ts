import { LevelOfService, RoadHierarchy, RouteClass } from "@/types/traffic";

export function formatHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getLosColor(los: LevelOfService): string {
  switch (los) {
    case "A":
      return "#10b981";
    case "B":
      return "#22c55e";
    case "C":
      return "#84cc16";
    case "D":
      return "#eab308";
    case "E":
      return "#f97316";
    case "F":
      return "#ef4444";
  }
}

export function getLosBadgeClasses(los: LevelOfService): string {
  switch (los) {
    case "A":
    case "B":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "C":
      return "bg-lime-500/15 text-lime-300 border-lime-500/30";
    case "D":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "E":
      return "bg-orange-500/15 text-orange-300 border-orange-500/35";
    case "F":
      return "bg-red-500/20 text-red-300 border-red-500/40";
  }
}

export function getRouteClassLabel(routeClass: RouteClass): string {
  switch (routeClass) {
    case "ruta_larga":
      return "Ruta Larga (Periférica)";
    case "ruta_intermedia":
      return "Ruta Intermedia (Hubs)";
    case "ruta_corta":
      return "Ruta Corta (Paradas Locales)";
  }
}

export function getRouteClassShort(routeClass: RouteClass): string {
  switch (routeClass) {
    case "ruta_larga":
      return "Larga";
    case "ruta_intermedia":
      return "Intermedia";
    case "ruta_corta":
      return "Local";
  }
}

export function getHierarchyLabel(h: RoadHierarchy): string {
  switch (h) {
    case "arterial_periferica":
      return "Arterial Periférica";
    case "corredor_estructurador":
      return "Corredor Estructurador";
    case "via_colectora":
      return "Vía Colectora";
    case "calle_centrica":
      return "Calle Céntrica";
  }
}
