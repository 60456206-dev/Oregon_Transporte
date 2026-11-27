"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Play,
  Route,
} from "lucide-react";
import { APP_BRAND } from "@/lib/brand";
import { SimulationOutput } from "@/types/traffic";

interface PresentationDeckViewProps {
  simulation: SimulationOutput;
  onJumpToSimulation: () => void;
}

interface SlideSpec {
  id: string;
  section: string;
  title: string;
  speakerNotes: string;
}

const SLIDES: SlideSpec[] = [
  {
    id: "hook",
    section: "1 · El problema en Puno",
    title: "Congestión crítica por vehículos menores en el centro histórico de Puno",
    speakerNotes:
      "Abrir con el contexto real de Puno: calles angostas entre los cerros y el Lago Titicaca saturadas por 45-48 empresas de combis (+50 rutas RTU). Explicar que tanto rutas largas como locales cruzan las mismas cuadras en horas punta.",
  },
  {
    id: "calendar",
    section: "2 · Evidencia histórica",
    title: "Picos predecibles: cronograma anual y horarios críticos",
    speakerNotes:
      "Mostrar que la congestión no es aleatoria: se repite cada sábado en la Feria Sabatina (Av. El Sol), en febrero por la Candelaria (2.10x), en noviembre por el Aniversario de Puno (1.92x) y en horarios escolares/UNA Puno (>19,000 estudiantes).",
  },
  {
    id: "algorithm",
    section: "3 · Algoritmo propuesto",
    title: "Detección BPR y redirección diferenciada según paradas y longitud",
    speakerNotes:
      "Explicar el aporte central del proyecto: no desviamos todas las combis igual. Extraemos primero las rutas largas hacia Av. Costanera y Circunvalación, mientras las rutas cortas conservan el 100% de sus paradas obligatorias bordeando solo las cuadras saturadas.",
  },
  {
    id: "evidence",
    section: "4 · Resultados de simulación en vivo",
    title: "Impacto medido en tiempo real sobre la red vial de Puno",
    speakerNotes:
      "Los indicadores en esta diapositiva se alimentan directamente del motor activo. Invitar al jurado o audiencia a pasar al mapa en vivo para inyectar un bloqueo o crear una combi personalizada.",
  },
  {
    id: "architecture",
    section: "5 · Arquitectura y escalabilidad",
    title: "Plataforma web en Next.js preparada para integración municipal",
    speakerNotes:
      "Resaltar el stack moderno (Next.js App Router, grafo georreferenciado WGS84 de 32 intersecciones y 56 tramos reales de OpenStreetMap siguiendo calles transitables de Puno con verificación en Google Maps, API de simulación e ingesta personalizada) y la ruta hacia sensores GPS/IoT con la MPP.",
  },
];

export default function PresentationDeckView({
  simulation,
  onJumpToSimulation,
}: PresentationDeckViewProps) {
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentSlide = SLIDES[index];
  const { metrics } = simulation;
  const longRouteSample = simulation.routeResults.find(
    (r) => r.routeClass === "ruta_larga"
  );
  const shortRouteSample = simulation.routeResults.find(
    (r) => r.routeClass === "ruta_corta"
  );

  return (
    <div className="mx-auto flex min-h-[calc(100vh-60px)] max-w-6xl flex-col justify-between px-4 py-6 sm:px-6">
      {/* Top Deck Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-white/[0.1] bg-[#141417] px-3 py-1 font-mono text-xs text-zinc-200">
            {index + 1} / {SLIDES.length}
          </span>
          <span className="text-xs font-medium text-zinc-400">
            {currentSlide.section}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              showNotes
                ? "border-white/[0.22] bg-[#222227] text-zinc-100"
                : "border-white/[0.08] bg-[#121214] text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            Notas del expositor
          </button>

          <button
            type="button"
            onClick={onJumpToSimulation}
            className="flex items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
          >
            <Play className="h-3.5 w-3.5" />
            Abrir simulación en vivo
          </button>
        </div>
      </div>

      {/* Main 16:9 Editorial Obsidian Slide Stage */}
      <div className="my-5 flex flex-1 flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#111113] p-8 shadow-2xl sm:p-11">
        <div>
          <p className="text-sm font-medium text-zinc-400">{currentSlide.section}</p>
          <h1 className="mt-2.5 max-w-4xl text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl sm:leading-[1.15]">
            {currentSlide.title}
          </h1>

          {/* Slide 1: Hook & Real Problem */}
          {currentSlide.id === "hook" && (
            <div className="mt-9 grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-6">
                <span className="font-mono text-4xl font-semibold text-[#e5989e] tabular-nums">
                  45–48
                </span>
                <p className="mt-3 text-base font-semibold text-zinc-100">
                  Empresas de combis en +50 rutas RTU
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Sobreoferta de vehículos menores M2 (~15% informalidad) compitiendo por el mismo
                  carril en calles angostas del Cercado.
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-6">
                <span className="font-mono text-4xl font-semibold text-[#deb578] tabular-nums">
                  LOS E–F
                </span>
                <p className="mt-3 text-base font-semibold text-zinc-100">
                  Colapso crónico en arterias eje
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Av. El Sol, Av. Simón Bolívar, Av. La Torre y Jr. Tacna descienden por debajo de
                  10 km/h en horas punta.
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-6">
                <span className="font-mono text-4xl font-semibold text-zinc-100 tabular-nums">
                  &gt;60%
                </span>
                <p className="mt-3 text-base font-semibold text-zinc-100">
                  Viajes concentrados en vías céntricas
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Rutas largas (Alto Puno ↔ Salcedo) atraviesan mercados céntricos pese a no tener
                  paradas obligatorias ahí.
                </p>
              </div>
            </div>
          )}

          {/* Slide 2: Historical Schedule */}
          {currentSlide.id === "calendar" && (
            <div className="mt-9 grid gap-4 md:grid-cols-2">
              {[
                {
                  badge: "2.10x · Febrero",
                  title: "Festividad Virgen de la Candelaria",
                  desc: "Cierre total de Av. Simón Bolívar, Av. Floral, Estadio Torres Belón y Cercado por concursos y Gran Parada.",
                },
                {
                  badge: "1.92x · Noviembre",
                  title: "Aniversario de Puno (4 Nov) y Todos los Santos",
                  desc: "Corso Eco-Alegórico, escenificación en el Lago Titicaca y saturación masiva en accesos a cementerios.",
                },
                {
                  badge: "1.75x · Todos los sábados",
                  title: "Feria Sabatina (Av. El Sol y Bellavista)",
                  desc: "Bloqueo semanal más persistente de la ciudad: puestos ocupan carriles clave entre 06:00 y 17:00.",
                },
                {
                  badge: "1.55x · Mar / Ago + Lluvias Dic–Mar",
                  title: "Picos escolares, UNA Puno (>19k) y lluvias",
                  desc: "Horarios 07:00–09:00, 12:30–14:30 y 17:30–20:00 agravados por aniegos que restan hasta 25% de capacidad vial.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5"
                >
                  <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-xs font-medium text-[#deb578]">
                    {item.badge}
                  </span>
                  <h3 className="mt-3.5 text-lg font-semibold text-zinc-100">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              ))}
            </div>
          )}

          {/* Slide 3: Differentiated Algorithm */}
          {currentSlide.id === "algorithm" && (
            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#739cc7]/25 bg-[#16161a] p-6">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#a6c4e2]">
                  <Route className="h-4 w-4" />
                  1 · Ruta Larga / Expresa
                </div>
                <h3 className="mt-3 text-lg font-semibold text-zinc-100">
                  Desvío periférico total
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Penaliza el casco histórico (×3.4) y bonifica{" "}
                  <strong className="text-zinc-200">Av. Costanera</strong> y{" "}
                  <strong className="text-zinc-200">Av. Circunvalación</strong>. Libera carriles
                  céntricos antes de enrutar líneas locales.
                </p>
              </div>

              <div className="rounded-2xl border border-[#c89452]/25 bg-[#16161a] p-6">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#deb578]">
                  <Route className="h-4 w-4" />
                  2 · Ruta Intermedia (Hubs)
                </div>
                <h3 className="mt-3 text-lg font-semibold text-zinc-100">
                  Corredores paralelos balanceados
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Ejecuta Dijkstra por tramos garantizando hubs obligatorios (UNA Puno, Terminal
                  Terrestre), migrando dinámicamente fuera de vías con saturación &gt;78%.
                </p>
              </div>

              <div className="rounded-2xl border border-[#a194ba]/25 bg-[#16161a] p-6">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#c4badb]">
                  <Route className="h-4 w-4" />
                  3 · Ruta Corta / Local
                </div>
                <h3 className="mt-3 text-lg font-semibold text-zinc-100">
                  Paradas obligatorias intactas
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Respeta el 100% de paraderos locales (Mercado Central, Hospital Regional,
                  Laykakota), realizando micro-desvíos solo alrededor de cuadras bloqueadas.
                </p>
              </div>
            </div>
          )}

          {/* Slide 4: Live Simulation Evidence */}
          {currentSlide.id === "evidence" && (
            <div className="mt-8 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                  <span className="text-xs text-zinc-400">Reducción tiempo viaje</span>
                  <div className="mt-1.5 font-mono text-3xl font-semibold text-[#8cc4a6] tabular-nums">
                    -{metrics.pctTimeReduction}%
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                    {metrics.baselineAvgTravelTimeMin} → {metrics.avgTravelTimeMin} min
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                  <span className="text-xs text-zinc-400">Velocidad promedio red</span>
                  <div className="mt-1.5 font-mono text-3xl font-semibold text-zinc-100 tabular-nums">
                    {metrics.avgNetworkSpeedKmh} km/h
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                    Sin algoritmo: {metrics.baselineAvgSpeedKmh} km/h
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                  <span className="text-xs text-zinc-400">Tramos críticos (LOS E–F)</span>
                  <div className="mt-1.5 font-mono text-3xl font-semibold text-[#deb578] tabular-nums">
                    {metrics.congestedEdgeCount}
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                    Antes: {metrics.baselineCongestedEdgeCount} tramos saturados
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                  <span className="text-xs text-zinc-400">CO₂ estimado evitado</span>
                  <div className="mt-1.5 font-mono text-3xl font-semibold text-[#8cc4a6] tabular-nums">
                    {metrics.estimatedCo2SavedKgPerHour} kg/h
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">Por menor tiempo en ralentí</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {longRouteSample && (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#a6c4e2]">
                        Ruta Larga · {longRouteSample.rtuCode}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#8cc4a6]">
                        -{longRouteSample.timeSavedMin} min
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-zinc-100">
                      {longRouteSample.strategyLabel}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {longRouteSample.decisionExplanation}
                    </p>
                  </div>
                )}

                {shortRouteSample && (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#c4badb]">
                        Ruta Local · {shortRouteSample.rtuCode}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#8cc4a6]">
                        -{shortRouteSample.timeSavedMin} min
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-zinc-100">
                      {shortRouteSample.strategyLabel}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {shortRouteSample.decisionExplanation}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Slide 5: Architecture & Next Steps */}
          {currentSlide.id === "architecture" && (
            <div className="mt-9 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-6">
                <h3 className="text-base font-semibold text-zinc-100">
                  Implementación técnica actual
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-zinc-400">
                  <li>
                    • <strong className="text-zinc-200">Next.js App Router + TypeScript:</strong>{" "}
                    arquitectura modular con API REST{" "}
                    <code className="font-mono text-xs text-zinc-200">/api/simulate</code>.
                  </li>
                  <li>
                    • <strong className="text-zinc-200">Doble visor sobre calles reales:</strong>{" "}
                    cartografía real OpenStreetMap (Oscuro, Mapa Vial, Satélite) y red vectorial
                    con trazados reales curvos (sin Jr. Lima peatonal) verificables en Google Maps.
                  </li>
                  <li>
                    • <strong className="text-zinc-200">Motor BPR + Dijkstra multicriterio:</strong>{" "}
                    balanceo iterativo respetando paradas obligatorias.
                  </li>
                  <li>
                    • <strong className="text-zinc-200">Estudio de datos:</strong> inserción de
                    incidentes, rutas RTU y fechas con exportación JSON.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#16161a] p-6">
                <h3 className="text-base font-semibold text-zinc-100">
                  Siguientes pasos hacia despliegue en Puno
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-zinc-400">
                  <li>
                    • Conexión con telemetría GPS de flotas autorizadas bajo la Ordenanza N.°
                    106-2026 de la MPP.
                  </li>
                  <li>
                    • Alertas móviles para conductores de combis indicando el desvío asignado por
                    cuadra.
                  </li>
                  <li>
                    • Calibración continua con conteos vehiculares de cámaras municipales y datos
                    SENAMHI de lluvia.
                  </li>
                  <li>
                    • Definición del nombre oficial de marca ({APP_BRAND.workingName} es
                    provisional).
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Progress & Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-white/[0.07] pt-5">
          <div className="flex items-center gap-2">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-8 bg-[#f4f4f5]" : "w-2 bg-zinc-700 hover:bg-zinc-500"
                }`}
                aria-label={`Ir a diapositiva ${i + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#16161a] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#1f1f25] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </button>
            <button
              type="button"
              disabled={index === SLIDES.length - 1}
              onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
              className="flex items-center gap-1 rounded-full bg-[#f4f4f5] px-3.5 py-1.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white disabled:opacity-35"
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Speaker Notes */}
      {showNotes && (
        <div className="rounded-2xl border border-white/[0.1] bg-[#141417] px-5 py-4 text-xs leading-relaxed text-zinc-300">
          <strong className="text-zinc-100">Guía para el expositor: </strong>
          {currentSlide.speakerNotes}
        </div>
      )}
    </div>
  );
}
