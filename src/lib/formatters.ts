import { LevelOfService, RoadHierarchy, RouteClass } from "@/types/traffic";

export function formatHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Desaturated, matte architectural pigments (zero neon) inspired by Apple Maps Dark & Mobbin UI.
 */
export function getLosColor(los: LevelOfService): string {
  switch (los) {
    case "A":
      return "#4d8f6e"; // Muted sage
    case "B":
      return "#5d9976"; // Soft sage
    case "C":
      return "#93945f"; // Muted olive
    case "D":
      return "#c2924e"; // Warm ochre
    case "E":
      return "#c4714d"; // Terracotta rust
    case "F":
      return "#bd4f57"; // Matte carmine
  }
}

export function getLosBadgeClasses(los: LevelOfService): string {
  switch (los) {
    case "A":
    case "B":
      return "bg-[#4d8f6e]/15 text-[#8cc4a6] border-[#4d8f6e]/30";
    case "C":
      return "bg-[#93945f]/15 text-[#c7c894] border-[#93945f]/30";
    case "D":
      return "bg-[#c2924e]/15 text-[#deb578] border-[#c2924e]/30";
    case "E":
      return "bg-[#c4714d]/15 text-[#e29b7c] border-[#c4714d]/30";
    case "F":
      return "bg-[#bd4f57]/18 text-[#e3868d] border-[#bd4f57]/35";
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
