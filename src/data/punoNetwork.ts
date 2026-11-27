import {
  PUNO_REAL_EDGE_GEOMETRIES,
  PUNO_REAL_NODE_COORDS,
} from "@/data/punoRealGeometry";
import { RoadEdge, RoadNode } from "@/types/traffic";

function realCoord(id: string): { lat: number; lng: number } {
  const c = PUNO_REAL_NODE_COORDS[id];
  if (!c) {
    throw new Error(`Missing real OSM coordinates for node: ${id}`);
  }
  return c;
}

export const PUNO_NODES: RoadNode[] = [
  // Zona Norte y Expansión
  {
    id: "alto_puno",
    name: "Alto Puno (Av. Huerta Huaraya — Paradero Norte)",
    shortName: "Alto Puno",
    ...realCoord("alto_puno"),
    zone: "norte",
    isMajorStop: true,
    landmarkType: "barrio",
    description:
      "Centro poblado en zona norte alta sobre Av. Huerta Huaraya; origen masivo de combis hacia UNA, Cercado y Salcedo.",
  },
  {
    id: "desvio_juliaca",
    name: "Desvío Salida Juliaca (Av. Huerta Huaraya / Av. Juliaca)",
    shortName: "Salida Juliaca",
    ...realCoord("desvio_juliaca"),
    zone: "norte",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Empalme norte real entre Av. Huerta Huaraya y la vía troncal Av. Juliaca (Carretera Longitudinal).",
  },
  {
    id: "circunvalacion_norte",
    name: "Av. Circunvalación Norte / Av. Juliaca",
    shortName: "Circunv. Norte",
    ...realCoord("circunvalacion_norte"),
    zone: "periferia_oeste",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Enlace periférico troncal donde Av. Juliaca empalma con el anillo de Av. Circunvalación y Jr. Rómulo Díaz Dianderas.",
  },
  {
    id: "una_puno",
    name: "Universidad Nacional del Altiplano (UNA — Av. Sesquicentenario)",
    shortName: "UNA Puno",
    ...realCoord("una_puno"),
    zone: "universitario",
    isMajorStop: true,
    landmarkType: "universidad",
    description:
      "Puerta Principal de Ciudad Universitaria (>19,000 estudiantes) sobre Av. Sesquicentenario; principal generador de picos horarios.",
  },
  {
    id: "av_sesquicentenario",
    name: "Av. Sesquicentenario / Av. Floral (Puerta Sur UNA)",
    shortName: "Sesquicentenario",
    ...realCoord("av_sesquicentenario"),
    zone: "universitario",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Intersección real entre Av. Sesquicentenario, Jr. Jorge Basadre y Av. Floral con enlace directo a Av. Costanera.",
  },
  {
    id: "chulluni",
    name: "Chulluni / Av. Sesquicentenario (Desvío Isla Esteves)",
    shortName: "Chulluni",
    ...realCoord("chulluni"),
    zone: "riberena",
    isMajorStop: false,
    landmarkType: "barrio",
    description:
      "Acceso ribereño noreste hacia el Lago Titicaca, Av. Paisajista e Isla Esteves.",
  },

  // Zona Norte-Centro (Bellavista, Floral, Estadio, Costanera Norte)
  {
    id: "arco_deustua",
    name: "Arco Deustua / Av. La Torre con Av. Floral",
    shortName: "Arco Deustua",
    ...realCoord("arco_deustua"),
    zone: "centro_historico",
    isMajorStop: false,
    landmarkType: "plaza",
    description:
      "Ingreso vehicular norte al casco histórico por Av. La Torre y Av. Floral, a metros del Arco Deustua.",
  },
  {
    id: "mercado_bellavista",
    name: "Mercado Bellavista (Av. Floral / Av. El Sol)",
    shortName: "Mdo. Bellavista",
    ...realCoord("mercado_bellavista"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "mercado",
    description:
      "Intersección real de Av. Floral con Av. El Sol junto al Mercado Bellavista; alta fricción peatonal y ferial.",
  },
  {
    id: "estadio_torres_belon",
    name: "Estadio E. Torres Belón (Av. El Sol / Jr. Los Incas)",
    shortName: "Estadio Belón",
    ...realCoord("estadio_torres_belon"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "plaza",
    description:
      "Sede central de concursos de la Candelaria en el cruce real de Av. El Sol con Jr. Los Incas.",
  },
  {
    id: "costanera_norte",
    name: "Av. Costanera Norte / Jr. Lampa (Bahía)",
    shortName: "Costanera Norte",
    ...realCoord("costanera_norte"),
    zone: "riberena",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Corredor rápido ribereño paralelo a la Bahía del Titicaca; ideal para desviar rutas largas desde UNA y Bellavista.",
  },
  {
    id: "puerto_muelle",
    name: "Puerto Muelle Puno (Av. Costanera / Av. Titicaca)",
    shortName: "Puerto Muelle",
    ...realCoord("puerto_muelle"),
    zone: "riberena",
    isMajorStop: true,
    landmarkType: "plaza",
    description:
      "Acceso vehicular al Muelle de los Turistas del Lago Titicaca en la intersección Av. Costanera con Av. Titicaca.",
  },

  // Casco Histórico y Núcleo Comercial (100% vías vehiculares — Jr. Lima es peatonal)
  {
    id: "circunvalacion_oeste",
    name: "Av. Circunvalación Oeste / Jr. Puno (Huajsapata)",
    shortName: "Circunv. Oeste",
    ...realCoord("circunvalacion_oeste"),
    zone: "periferia_oeste",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Anillo troncal oeste sobre ladera de Huajsapata que rodea el casco histórico evitando calles angostas.",
  },
  {
    id: "parque_pino",
    name: "Parque Pino (Jr. Deza / Jr. Arequipa — Borde Vehicular)",
    shortName: "Parque Pino",
    ...realCoord("parque_pino"),
    zone: "centro_historico",
    isMajorStop: true,
    landmarkType: "plaza",
    description:
      "Paradero vehicular norte del Parque Pino sobre Jr. Deza y Jr. Arequipa (el Paseo Jr. Lima es estrictamente peatonal).",
  },
  {
    id: "mercado_central",
    name: "Mercado Central / Plaza Vea (Av. La Torre / Jr. Oquendo)",
    shortName: "Mdo. Central",
    ...realCoord("mercado_central"),
    zone: "centro_historico",
    isMajorStop: true,
    landmarkType: "mercado",
    description:
      "Polo comercial crítico en Av. La Torre con Jr. Oquendo; alta demanda de paradas locales de combis y colectivos.",
  },
  {
    id: "plaza_armas",
    name: "Plaza de Armas (Jr. Puno / Jr. Arequipa — Perímetro Vehicular)",
    shortName: "Plaza de Armas",
    ...realCoord("plaza_armas"),
    zone: "centro_historico",
    isMajorStop: true,
    landmarkType: "plaza",
    description:
      "Acceso vehicular institucional de Plaza de Armas por Jr. Puno y Jr. Arequipa (sin transitar por Jr. Lima peatonal).",
  },
  {
    id: "jr_tacna_centro",
    name: "Jr. Tacna / Jr. Carabaya",
    shortName: "Jr. Tacna",
    ...realCoord("jr_tacna_centro"),
    zone: "centro_historico",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Intersección céntrica crítica reportada con LOS E–F en estudios de microsimulación vial de la UNA Puno.",
  },
  {
    id: "av_la_torre_centro",
    name: "Jr. Tacna / Jr. Puno (Eje Colector Centro)",
    shortName: "Tacna / Puno",
    ...realCoord("av_la_torre_centro"),
    zone: "centro_historico",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Continuación vehicular sur de Av. La Torre sobre Jr. Tacna con Jr. Puno y Jr. del Puerto; alta fricción escolar.",
  },
  {
    id: "av_el_sol_norte",
    name: "Óvalo Ramón Castilla / Av. El Sol",
    shortName: "Óvalo Castilla",
    ...realCoord("av_el_sol_norte"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Óvalo Ramón Castilla sobre Av. El Sol; tramo crítico ocupado cada sábado por la Feria Sabatina.",
  },
  {
    id: "mercado_union",
    name: "Mercado Unión y Dignidad (Av. Simón Bolívar / Jr. Carabaya)",
    shortName: "Mdo. Unión",
    ...realCoord("mercado_union"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "mercado",
    description:
      "Principal centro de abastos sobre Av. Simón Bolívar y Jr. 1ro de Mayo; intensa rotación de pasajeros.",
  },
  {
    id: "av_bolivar_centro",
    name: "Av. Simón Bolívar / Jr. Túpac Amaru",
    shortName: "Av. Bolívar",
    ...realCoord("av_bolivar_centro"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Eje longitudinal de Av. Simón Bolívar entre Mercado Unión y Terminal Terrestre; ruta oficial de la Gran Parada.",
  },
  {
    id: "costanera_centro",
    name: "Av. Costanera Centro / Jr. Túpac Amaru (Malecón)",
    shortName: "Costanera Centro",
    ...realCoord("costanera_centro"),
    zone: "riberena",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Arterial ribereña de alta fluidez paralela a Av. Simón Bolívar junto al Malecón Eco-Turístico.",
  },

  // Zona Centro-Sur (Hospital, Laykakota, Terminal, Costanera Sur)
  {
    id: "circunvalacion_sur",
    name: "Av. Circunvalación Sur / Cementerio Central Laykakota",
    shortName: "Circunv. Sur",
    ...realCoord("circunvalacion_sur"),
    zone: "periferia_oeste",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Tramo sur de Av. Circunvalación junto al Cementerio Central (punto crítico en Todos los Santos).",
  },
  {
    id: "av_la_torre_sur",
    name: "Óvalo Dante Nava / Jr. Tacna Sur",
    shortName: "Óvalo Dante Nava",
    ...realCoord("av_la_torre_sur"),
    zone: "centro_historico",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Óvalo real de distribución donde confluyen Jr. Tacna, Jr. Arequipa y Av. Laykakota.",
  },
  {
    id: "hospital_butron",
    name: "Hospital Regional M. Núñez Butrón (Av. El Sol)",
    shortName: "Hospital Regional",
    ...realCoord("hospital_butron"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "hospital",
    description:
      "Principal hospital regional de Puno sobre Av. El Sol con Jr. Túpac Amaru; parada prioritaria de rutas locales.",
  },
  {
    id: "mercado_laykakota",
    name: "Mercado Laykakota (Av. El Sol / Psje. Banchero Rossi)",
    shortName: "Mdo. Laykakota",
    ...realCoord("mercado_laykakota"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "mercado",
    description:
      "Mercado tradicional sobre Av. El Sol Sur con alta fricción por paraderos informales y descarga comercial.",
  },
  {
    id: "terminal_terrestre",
    name: "Terminal Terrestre de Puno (Av. Simón Bolívar / Jr. 1ro de Mayo)",
    shortName: "Terminal Terrestre",
    ...realCoord("terminal_terrestre"),
    zone: "comercial",
    isMajorStop: true,
    landmarkType: "terminal",
    description:
      "Hub interprovincial e interregional de Puno; alta confluencia de buses, taxis y combis urbanas.",
  },
  {
    id: "costanera_sur",
    name: "Óvalo Manco Cápac / Av. Costanera Sur",
    shortName: "Óvalo Manco Cápac",
    ...realCoord("costanera_sur"),
    zone: "riberena",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Óvalo Manco Cápac y Mama Ocllo sobre Av. Costanera Sur; enlace directo entre Terminal Terrestre y vía expresa ribereña.",
  },
  {
    id: "av_ejercito_norte",
    name: "Av. El Ejército / Av. El Sol (Empalme Laykakota)",
    shortName: "Av. El Ejército",
    ...realCoord("av_ejercito_norte"),
    zone: "sur",
    isMajorStop: true,
    landmarkType: "interseccion",
    description:
      "Empalme real donde confluyen Av. El Sol, Av. Laykakota y el arranque de Av. El Ejército hacia Chanu Chanu.",
  },

  // Zona Sur y Expansión (Chanu Chanu, Óvalo Salcedo, Salcedo, Jayllihuaya)
  {
    id: "chanu_chanu",
    name: "Urb. Chanu Chanu (Av. El Ejército)",
    shortName: "Chanu Chanu",
    ...realCoord("chanu_chanu"),
    zone: "sur",
    isMajorStop: true,
    landmarkType: "barrio",
    description:
      "Sector residencial sur sobre Av. El Ejército donde también desemboca la vía troncal Av. Circunvalación Sur.",
  },
  {
    id: "costanera_salcedo",
    name: "Óvalo Salcedo (Av. Costanera / Panamericana Sur)",
    shortName: "Óvalo Salcedo",
    ...realCoord("costanera_salcedo"),
    zone: "riberena",
    isMajorStop: false,
    landmarkType: "interseccion",
    description:
      "Óvalo real de integración sur donde convergen Av. Costanera, Carretera Longitudinal (Panamericana Sur) y Av. El Estudiante.",
  },
  {
    id: "salcedo_tepro",
    name: "Salcedo / Tepro (Av. El Estudiante)",
    shortName: "Salcedo",
    ...realCoord("salcedo_tepro"),
    zone: "sur",
    isMajorStop: true,
    landmarkType: "barrio",
    description:
      "Gran centro poblado sur sobre Av. El Estudiante; destino y origen de rutas largas (RTU-03, RTU-12).",
  },
  {
    id: "jayllihuaya",
    name: "Jayllihuaya (Panamericana Sur / Av. Orgullo Aymara)",
    shortName: "Jayllihuaya",
    ...realCoord("jayllihuaya"),
    zone: "sur",
    isMajorStop: true,
    landmarkType: "barrio",
    description:
      "Centro poblado de expansión sureste sobre la salida Panamericana Sur hacia Ilave y Desaguadero.",
  },
];

const nodeMap = new Map(PUNO_NODES.map((n) => [n.id, n]));

function makeEdge(
  id: string,
  from: string,
  to: string,
  streetName: string,
  hierarchy: RoadEdge["hierarchy"],
  lanes: number,
  capacityVehPerHour: number,
  freeFlowSpeedKmh: number,
  baseDemandFactor: number,
  rainVulnerability: number
): RoadEdge {
  const n1 = nodeMap.get(from);
  const n2 = nodeMap.get(to);
  if (!n1 || !n2) {
    throw new Error(`Invalid node reference in edge ${id}: ${from} -> ${to}`);
  }
  const realGeom = PUNO_REAL_EDGE_GEOMETRIES[id];
  if (!realGeom) {
    throw new Error(`Missing real OSM street geometry for edge ${id}`);
  }
  return {
    id,
    from,
    to,
    streetName,
    hierarchy,
    lanes,
    capacityVehPerHour,
    freeFlowSpeedKmh,
    distanceKm: realGeom.distanceKm,
    baseDemandFactor,
    rainVulnerability,
    bidirectional: true,
    geometry: realGeom.geometry,
    osmStreets: realGeom.osmStreets,
  };
}

export const PUNO_EDGES: RoadEdge[] = [
  // 1. Eje Norte y Accesos (Alto Puno — Salida Juliaca — UNA Puno — Chulluni)
  makeEdge("e_alto_huerta", "alto_puno", "desvio_juliaca", "Av. Huerta Huaraya", "via_colectora", 2, 780, 38, 0.46, 0.2),
  makeEdge("e_huerta_circn", "desvio_juliaca", "circunvalacion_norte", "Av. Juliaca (Tramo Norte — Circunvalación)", "arterial_periferica", 3, 1320, 50, 0.34, 0.14),
  makeEdge("e_huerta_una", "desvio_juliaca", "una_puno", "Av. Juliaca / Av. Panamá / Jr. Jorge Basadre (Acceso UNA)", "corredor_estructurador", 2, 980, 40, 0.44, 0.2),
  makeEdge("e_circn_sesqui", "circunvalacion_norte", "av_sesquicentenario", "Av. Alto de la Alianza / Av. Panamá", "via_colectora", 2, 820, 36, 0.38, 0.18),
  makeEdge("e_una_chulluni", "una_puno", "chulluni", "Av. Sesquicentenario Norte (Desvío Isla Esteves)", "arterial_periferica", 3, 1260, 48, 0.3, 0.14),
  makeEdge("e_una_sesqui", "una_puno", "av_sesquicentenario", "Av. Sesquicentenario (Puerta Principal — Puerta Sur UNA)", "corredor_estructurador", 2, 820, 34, 0.68, 0.24),
  makeEdge("e_sesqui_costn", "av_sesquicentenario", "costanera_norte", "Av. Floral / Inicio Av. Costanera Norte", "arterial_periferica", 3, 1380, 48, 0.32, 0.16),

  // 2. Anillo Periférico Oeste (Av. Circunvalación — Vía Troncal de Alivio)
  makeEdge("e_circn_circo", "circunvalacion_norte", "circunvalacion_oeste", "Av. Circunvalación Oeste (Tramo Norte)", "arterial_periferica", 3, 1360, 50, 0.32, 0.15),
  makeEdge("e_circo_circs", "circunvalacion_oeste", "circunvalacion_sur", "Av. Circunvalación Oeste (Tramo Sur — Cementerio)", "arterial_periferica", 3, 1340, 48, 0.34, 0.16),
  makeEdge("e_circs_ejercito", "circunvalacion_sur", "av_ejercito_norte", "Av. Circunvalación Sur / Jr. F. Martín de Porres — Av. El Sol", "via_colectora", 2, 880, 38, 0.42, 0.18),
  makeEdge("e_circs_chanu", "circunvalacion_sur", "chanu_chanu", "Av. Circunvalación Sur — Empalme Av. El Ejército", "arterial_periferica", 3, 1360, 50, 0.34, 0.16),
  makeEdge("e_circn_arco", "circunvalacion_norte", "arco_deustua", "Jr. Rómulo Díaz Dianderas / Av. La Torre Norte", "via_colectora", 2, 740, 32, 0.52, 0.22),
  makeEdge("e_circo_pino", "circunvalacion_oeste", "parque_pino", "Av. Circunvalación / Óvalo Caracter / Jr. Deza Alto", "calle_centrica", 1, 480, 24, 0.44, 0.24),
  makeEdge("e_circo_plaza", "circunvalacion_oeste", "plaza_armas", "Jr. Puno Alto", "calle_centrica", 1, 460, 22, 0.46, 0.24),
  makeEdge("e_circs_latorres", "circunvalacion_sur", "av_la_torre_sur", "Jr. Apurímac / Av. Laykakota — Óvalo Dante Nava", "via_colectora", 2, 720, 30, 0.45, 0.22),

  // 3. Corredor Universitario y Bellavista (Av. Floral / Jr. Lampa)
  makeEdge("e_sesqui_bellavista", "av_sesquicentenario", "mercado_bellavista", "Av. Floral (UNA — Mercado Bellavista)", "corredor_estructurador", 2, 760, 32, 0.66, 0.28),
  makeEdge("e_bellavista_estadio", "mercado_bellavista", "estadio_torres_belon", "Av. El Sol Norte (Bellavista — Estadio Torres Belón)", "corredor_estructurador", 2, 720, 30, 0.72, 0.3),
  makeEdge("e_bellavista_arco", "mercado_bellavista", "arco_deustua", "Av. Floral Oeste (Bellavista — Av. La Torre)", "via_colectora", 2, 680, 28, 0.54, 0.24),
  makeEdge("e_bellavista_costn", "mercado_bellavista", "costanera_norte", "Jr. Lampa Este (Enlace Av. Costanera Norte)", "via_colectora", 2, 840, 36, 0.38, 0.2),

  // 4. Casco Histórico y Calles Colectoras (100% vehiculares — excluye Jr. Lima peatonal)
  makeEdge("e_arco_pino", "arco_deustua", "parque_pino", "Av. La Torre / Jr. Deza (Acceso Parque Pino)", "calle_centrica", 1, 440, 22, 0.64, 0.26),
  makeEdge("e_arco_mcentral", "arco_deustua", "mercado_central", "Av. La Torre (Tramo Mercado Central)", "via_colectora", 2, 620, 26, 0.72, 0.26),
  makeEdge("e_pino_mcentral", "parque_pino", "mercado_central", "Jr. Deza / Jr. Oquendo (Parque Pino — Mdo. Central)", "calle_centrica", 1, 450, 20, 0.7, 0.28),
  makeEdge("e_pino_plaza", "parque_pino", "plaza_armas", "Jr. Deza / Jr. Moquegua (Borde Vehicular Jr. Lima)", "calle_centrica", 1, 420, 18, 0.72, 0.26),
  makeEdge("e_mcentral_latorre", "mercado_central", "av_la_torre_centro", "Jr. Oquendo / Jr. Tacna Norte (Tramo Escolar)", "via_colectora", 2, 600, 26, 0.74, 0.26),
  makeEdge("e_mcentral_estadio", "mercado_central", "estadio_torres_belon", "Jr. Oquendo / Jr. Los Incas (Plaza Vea — Estadio)", "via_colectora", 2, 620, 26, 0.66, 0.28),
  makeEdge("e_plaza_tacna", "plaza_armas", "jr_tacna_centro", "Jr. Arequipa / Jr. Cajamarca / Jr. Tacna", "calle_centrica", 1, 430, 20, 0.75, 0.28),
  makeEdge("e_plaza_latorre", "plaza_armas", "av_la_torre_centro", "Jr. Puno (Plaza de Armas — Jr. Tacna)", "calle_centrica", 1, 450, 22, 0.66, 0.25),
  makeEdge("e_latorrec_tacna", "av_la_torre_centro", "jr_tacna_centro", "Jr. Tacna (Jr. Puno — Jr. Carabaya)", "via_colectora", 2, 620, 26, 0.68, 0.26),
  makeEdge("e_tacna_latorres", "jr_tacna_centro", "av_la_torre_sur", "Jr. Tacna Sur (Carabaya — Óvalo Dante Nava)", "via_colectora", 2, 640, 28, 0.64, 0.26),
  makeEdge("e_latorrec_latorres", "plaza_armas", "av_la_torre_sur", "Jr. Arequipa Sur (Plaza de Armas — Óvalo Dante Nava)", "via_colectora", 2, 620, 26, 0.62, 0.25),
  makeEdge("e_latorrec_soln", "av_la_torre_centro", "av_el_sol_norte", "Jr. del Puerto / Óvalo Ramón Castilla", "calle_centrica", 1, 470, 22, 0.68, 0.28),
  makeEdge("e_latorrec_hosp", "jr_tacna_centro", "hospital_butron", "Jr. Ricardo Palma / Jr. Túpac Amaru (Enlace Hospital)", "via_colectora", 2, 620, 26, 0.56, 0.24),
  makeEdge("e_latorres_layka", "av_la_torre_sur", "mercado_laykakota", "Av. Laykakota (Óvalo Dante Nava — Mdo. Laykakota)", "via_colectora", 2, 640, 28, 0.58, 0.24),

  // 5. Corredor Estructurador Av. El Sol (Crítico en Feria Sabatina y Horas Punta)
  makeEdge("e_estadio_soln", "estadio_torres_belon", "av_el_sol_norte", "Av. El Sol (Estadio — Óvalo Ramón Castilla)", "corredor_estructurador", 2, 700, 30, 0.76, 0.34),
  makeEdge("e_soln_hosp", "av_el_sol_norte", "hospital_butron", "Av. El Sol (Feria Sabatina — Hospital Regional)", "corredor_estructurador", 2, 680, 28, 0.8, 0.36),
  makeEdge("e_hosp_layka", "hospital_butron", "mercado_laykakota", "Av. El Sol (Hospital — Mercado Laykakota)", "corredor_estructurador", 2, 660, 28, 0.82, 0.36),
  makeEdge("e_layka_ejercito", "mercado_laykakota", "av_ejercito_norte", "Av. El Sol Sur (Laykakota — Av. El Ejército)", "corredor_estructurador", 2, 760, 32, 0.68, 0.3),

  // 6. Corredor Estructurador Av. Simón Bolívar (Eje de Candelaria y Terminal)
  makeEdge("e_estadio_union", "estadio_torres_belon", "mercado_union", "Jr. Los Incas / Av. Simón Bolívar Norte", "corredor_estructurador", 3, 960, 36, 0.72, 0.32),
  makeEdge("e_soln_union", "av_el_sol_norte", "mercado_union", "Jr. Carabaya (Óvalo Castilla — Mdo. Unión)", "via_colectora", 2, 640, 26, 0.64, 0.28),
  makeEdge("e_union_bolivar", "mercado_union", "av_bolivar_centro", "Av. Simón Bolívar (Mdo. Unión — Jr. Túpac Amaru)", "corredor_estructurador", 3, 940, 36, 0.76, 0.32),
  makeEdge("e_bolivar_terminal", "av_bolivar_centro", "terminal_terrestre", "Av. Simón Bolívar Sur (Tramo Terminal Terrestre)", "corredor_estructurador", 3, 980, 38, 0.72, 0.32),
  makeEdge("e_hosp_terminal", "hospital_butron", "terminal_terrestre", "Jr. Túpac Amaru / Jr. Echenique (Hospital — Terminal)", "via_colectora", 2, 680, 30, 0.56, 0.26),
  makeEdge("e_layka_terminal", "mercado_laykakota", "terminal_terrestre", "Jr. Luis Banchero Rossi (Mdo. Laykakota — Terminal)", "via_colectora", 2, 700, 30, 0.58, 0.26),
  makeEdge("e_terminal_ejercito", "terminal_terrestre", "av_ejercito_norte", "Av. Simón Bolívar / Jr. Dante Nava — Av. El Ejército", "corredor_estructurador", 3, 1020, 40, 0.62, 0.28),

  // 7. Corredor Ribereño Av. Costanera (Principal Vía de Alivio para Rutas Largas)
  makeEdge("e_costn_muelle", "costanera_norte", "puerto_muelle", "Av. Costanera (Jr. Lampa — Puerto Muelle)", "arterial_periferica", 4, 1580, 54, 0.32, 0.18),
  makeEdge("e_muelle_union", "puerto_muelle", "mercado_union", "Av. Titicaca / Av. Simón Bolívar (Muelle — Mdo. Unión)", "via_colectora", 2, 740, 30, 0.54, 0.28),
  makeEdge("e_muelle_costc", "puerto_muelle", "costanera_centro", "Av. Costanera Centro (Bahía — Malecón)", "arterial_periferica", 4, 1600, 54, 0.3, 0.18),
  makeEdge("e_bolivar_costc", "av_bolivar_centro", "costanera_centro", "Jr. Túpac Amaru Este (Enlace Av. Costanera)", "via_colectora", 2, 820, 34, 0.44, 0.24),
  makeEdge("e_costc_costs", "costanera_centro", "costanera_sur", "Av. Costanera Sur (Malecón — Óvalo Manco Cápac)", "arterial_periferica", 4, 1620, 54, 0.3, 0.18),
  makeEdge("e_terminal_costs", "terminal_terrestre", "costanera_sur", "Jr. Luis Banchero Rossi / Óvalo Manco Cápac (Terminal — Costanera)", "via_colectora", 3, 1040, 40, 0.42, 0.2),

  // 8. Conexión Sur y Expansión (Av. El Ejército, Chanu Chanu, Óvalo Salcedo, Salcedo, Jayllihuaya)
  makeEdge("e_ejercito_chanu", "av_ejercito_norte", "chanu_chanu", "Av. El Ejército (Tramo Chanu Chanu)", "corredor_estructurador", 4, 1460, 48, 0.48, 0.2),
  makeEdge("e_costs_costsal", "costanera_sur", "costanera_salcedo", "Av. Costanera Sur (Óvalo Manco Cápac — Óvalo Salcedo)", "arterial_periferica", 4, 1680, 58, 0.26, 0.16),
  makeEdge("e_chanu_costsal", "chanu_chanu", "costanera_salcedo", "Av. El Ejército / Panamericana Sur — Óvalo Salcedo", "corredor_estructurador", 4, 1480, 50, 0.44, 0.18),
  makeEdge("e_costsal_salcedo", "costanera_salcedo", "salcedo_tepro", "Av. El Estudiante (Óvalo Salcedo — Salcedo Tepro)", "corredor_estructurador", 3, 1120, 44, 0.48, 0.2),
  makeEdge("e_costsal_jaylli", "costanera_salcedo", "jayllihuaya", "Panamericana Sur (Óvalo Salcedo — Jayllihuaya)", "arterial_periferica", 3, 1380, 56, 0.36, 0.16),
  makeEdge("e_salcedo_jaylli", "salcedo_tepro", "jayllihuaya", "Av. El Estudiante / Panamericana Sur / Av. Orgullo Aymara", "corredor_estructurador", 3, 1200, 48, 0.46, 0.18),
];

/**
 * Línea costera real de la Bahía Interior de Puno (Lago Titicaca)
 * referenciada sobre Chulluni, Isla Esteves, Malecón Titicaca, Muelle de los Turistas y Bahía Salcedo.
 */
export const PUNO_LAKE_SHORELINE: [number, number][] = [
  [-15.805, -69.988],
  [-15.816, -69.992],
  [-15.8225, -69.9985],
  [-15.8245, -70.0044], // Muelle Chulluni
  [-15.8282, -70.0145],
  [-15.8292, -70.0163], // Malecón Titicaca
  [-15.8330, -70.0162],
  [-15.8351, -70.0143], // Muelle de los Turistas
  [-15.8390, -70.0158],
  [-15.8442, -70.0148], // Borde Costanera / Terminal
  [-15.8490, -70.0115],
  [-15.8535, -70.0038],
  [-15.8595, -69.9965],
  [-15.8625, -69.9910],
  [-15.8572, -69.9810], // Embarcadero Bahía Sur
  [-15.8555, -69.9700],
];

export const PUNO_MAP_CENTER: [number, number] = [-15.8415, -70.0185];
