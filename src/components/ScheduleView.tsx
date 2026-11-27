"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calendar,
  CloudRain,
  Clock,
  MapPin,
  PlayCircle,
  TrendingUp,
} from "lucide-react";
import { MONTH_NAMES_ES, PUNO_HOURLY_PROFILE } from "@/data/punoSchedule";
import { HistoricalCalendarEvent } from "@/types/traffic";

interface ScheduleViewProps {
  events: HistoricalCalendarEvent[];
  onSimulateEvent: (eventId: string) => void;
}

const CATEGORY_LABELS: Record<HistoricalCalendarEvent["category"], string> = {
  festividad: "Festividad / Pasacalle",
  feria_recurrente: "Feria semanal",
  academico: "Escolar / UNA Puno",
  climatico: "Climático / Comercial",
  civico: "Cívico / Desfiles",
};

const CATEGORY_STYLES: Record<HistoricalCalendarEvent["category"], string> = {
  festividad: "border-[#bd4f57]/30 bg-[#bd4f57]/12 text-[#e5989e]",
  feria_recurrente: "border-[#c2924e]/30 bg-[#c2924e]/12 text-[#e0b77c]",
  academico: "border-[#739cc7]/30 bg-[#739cc7]/12 text-[#a8c6e5]",
  climatico: "border-white/[0.12] bg-white/[0.05] text-zinc-300",
  civico: "border-[#9a8db8]/30 bg-[#9a8db8]/12 text-[#c4badb]",
};

const CORRIDOR_BENCHMARKS = [
  {
    name: "Av. El Sol (Laykakota — Hospital)",
    role: "Corredor estructurador comercial",
    peakLos: "LOS F",
    avgPeakSpeed: "8.5 km/h",
    mainTrigger: "Feria Sabatina, mercados y paraderos informales",
    reliefRoute: "Av. Costanera Sur / Av. La Torre",
  },
  {
    name: "Av. Simón Bolívar (Unión — Terminal)",
    role: "Corredor longitudinal principal",
    peakLos: "LOS E–F",
    avgPeakSpeed: "10.2 km/h",
    mainTrigger: "Gran Parada Candelaria, Corso Aniversario, Terminal Terrestre",
    reliefRoute: "Av. Costanera Centro / Av. Circunvalación",
  },
  {
    name: "Av. La Torre y Jr. Tacna (Cercado)",
    role: "Colectora escolar y calles angostas",
    peakLos: "LOS E–F",
    avgPeakSpeed: "9.4 km/h",
    mainTrigger: "Ingreso escolar (07:15–08:30) y sobreoferta de combis",
    reliefRoute: "Extracción de rutas largas hacia anillo periférico",
  },
  {
    name: "Av. Floral y Sesquicentenario (UNA Puno)",
    role: "Eje universitario norte",
    peakLos: "LOS D–E",
    avgPeakSpeed: "12.8 km/h",
    mainTrigger: ">19,000 universitarios y concursos en Estadio Torres Belón",
    reliefRoute: "Av. Costanera Norte / Chulluni",
  },
  {
    name: "Av. Costanera y Av. Circunvalación",
    role: "Arteriales periféricas de alivio",
    peakLos: "LOS B–C",
    avgPeakSpeed: "38.5 km/h",
    mainTrigger: "Subutilizadas por combis de ruta larga que ingresan al centro",
    reliefRoute: "Eje asignado prioritariamente a rutas largas (RTU-03, 07, 12)",
  },
];

export default function ScheduleView({
  events,
  onSimulateEvent,
}: ScheduleViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const monthlyHeatmap = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const monthNum = idx + 1;
      const monthEvents = events.filter((e) => e.month === monthNum);
      const maxMultiplier = monthEvents.reduce(
        (m, e) => Math.max(m, e.demandMultiplier),
        1.12
      );
      const isRainy = monthNum === 1 || monthNum === 2 || monthNum === 3 || monthNum === 12;
      return {
        month: monthNum,
        name: MONTH_NAMES_ES[monthNum],
        short: MONTH_NAMES_ES[monthNum].slice(0, 3),
        count: monthEvents.length,
        maxMultiplier,
        isRainy,
      };
    });
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (selectedCategory !== "all" && ev.category !== selectedCategory) return false;
      if (selectedMonth !== null && ev.month !== selectedMonth && ev.month !== 0) {
        return false;
      }
      return true;
    });
  }, [events, selectedCategory, selectedMonth]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Header Summary */}
      <div className="flex flex-col justify-between gap-5 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Cronograma histórico de congestión en Puno
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Calendario anual y horarios punta basados en registros de la Municipalidad Provincial
            de Puno, estudios HCM/Synchro de la UNA Puno, festividades y temporada de lluvias.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] px-4 py-3">
            <span className="block text-[11px] text-zinc-500">Empresas MPP</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-zinc-100">
              45–48
            </span>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] px-4 py-3">
            <span className="block text-[11px] text-zinc-500">Rutas RTU</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-zinc-100">
              +50
            </span>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#121214] px-4 py-3">
            <span className="block text-[11px] text-zinc-500">Estudiantes UNA</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-zinc-100">
              &gt;19,000
            </span>
          </div>
        </div>
      </div>

      {/* Top Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 12-Month Matte Intensity Matrix */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <Calendar className="h-4 w-4 text-zinc-400" />
              Intensidad vial por mes
            </h2>
            {selectedMonth !== null && (
              <button
                type="button"
                onClick={() => setSelectedMonth(null)}
                className="text-xs text-zinc-300 underline-offset-4 hover:underline"
              >
                Ver todo el año
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Selecciona un mes para filtrar sus fechas críticas. El ícono de nube marca temporada de
            lluvias (Dic–Mar).
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {monthlyHeatmap.map((m) => {
              const isSelected = selectedMonth === m.month;
              const intensityClass =
                m.maxMultiplier >= 1.85
                  ? "border-[#bd4f57]/35 bg-[#bd4f57]/12 text-[#f0c7ca]"
                  : m.maxMultiplier >= 1.5
                    ? "border-[#c2924e]/35 bg-[#c2924e]/12 text-[#ebd0a8]"
                    : m.maxMultiplier >= 1.3
                      ? "border-white/[0.12] bg-[#1a1a1f] text-zinc-200"
                      : "border-white/[0.06] bg-[#0e0e10] text-zinc-400";

              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setSelectedMonth(isSelected ? null : m.month)}
                  className={`rounded-xl border p-2.5 text-left transition-all ${intensityClass} ${
                    isSelected ? "ring-1 ring-white" : "hover:border-white/[0.2]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{m.short}</span>
                    {m.isRainy && <CloudRain className="h-3.5 w-3.5 text-zinc-400" />}
                  </div>
                  <div className="mt-2 font-mono text-sm font-semibold tabular-nums">
                    {m.maxMultiplier.toFixed(2)}x
                  </div>
                  <div className="text-[10px] opacity-70">
                    {m.count > 0 ? `${m.count} evento(s)` : "Base + Sáb."}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desaturated Hourly Demand Chart */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5 lg:col-span-7">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <TrendingUp className="h-4 w-4 text-zinc-400" />
              Curva horaria de saturación vehicular (05:00 – 22:00)
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Comparativa de demanda relativa: Día Laborable, Feria Sabatina y Virgen de la
              Candelaria.
            </p>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={PUNO_HOURLY_PROFILE}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradCandMatte" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#bd4f57" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#bd4f57" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradSabMatte" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c2924e" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#c2924e" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradLabMatte" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#739cc7" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#739cc7" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                />
                <YAxis
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141417",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f4f4f5",
                  }}
                  formatter={(value: number) => [`${Math.round(value * 100)}%`, ""]}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#a1a1aa" }} />
                <Area
                  type="monotone"
                  dataKey="candelaria"
                  name="Candelaria (Feb)"
                  stroke="#bd4f57"
                  strokeWidth={1.8}
                  fill="url(#gradCandMatte)"
                />
                <Area
                  type="monotone"
                  dataKey="sabado_feria"
                  name="Feria Sabatina"
                  stroke="#c2924e"
                  strokeWidth={1.8}
                  fill="url(#gradSabMatte)"
                />
                <Area
                  type="monotone"
                  dataKey="laborable"
                  name="Día Laborable (Escolar/UNA)"
                  stroke="#739cc7"
                  strokeWidth={1.8}
                  fill="url(#gradLabMatte)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical Dates Filter & Mobbin Editorial Card Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-100">
            Fechas críticas y patrones recurrentes ({filteredEvents.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "Todas" },
              { id: "feria_recurrente", label: "Ferias semanales" },
              { id: "festividad", label: "Festividades" },
              { id: "academico", label: "Escolar / UNA" },
              { id: "civico", label: "Cívico" },
              { id: "climatico", label: "Lluvias / Comercial" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? "bg-[#f4f4f5] text-[#09090b]"
                    : "border border-white/[0.07] bg-[#121214] text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredEvents.map((ev) => (
            <article
              key={ev.id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#121214] p-5 transition-colors hover:border-white/[0.14]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[ev.category]}`}
                  >
                    {CATEGORY_LABELS[ev.category]}
                  </span>
                  <span className="font-mono text-xs font-semibold text-zinc-200 tabular-nums">
                    {ev.demandMultiplier.toFixed(2)}x
                  </span>
                </div>

                <h3 className="mt-3.5 text-sm font-semibold text-zinc-100">{ev.title}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                    {ev.dateRangeLabel}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px]">
                    <Clock className="h-3.5 w-3.5 text-zinc-500" />
                    {ev.peakHours}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                  {ev.impactSummary}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {ev.affectedCorridors.map((c) => (
                    <span
                      key={c}
                      className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-[#18181c] px-2.5 py-0.5 text-[11px] text-zinc-300"
                    >
                      <MapPin className="h-2.5 w-2.5 text-zinc-500" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                <span
                  className="max-w-[58%] truncate text-[11px] text-zinc-500"
                  title={ev.historicalBasis}
                >
                  {ev.historicalBasis}
                </span>
                <button
                  type="button"
                  onClick={() => onSimulateEvent(ev.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#f4f4f5] px-3.5 py-1.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  Simular fecha
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Critical Corridors Table */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-5">
        <h2 className="text-sm font-semibold text-zinc-100">
          Diagnóstico histórico de corredores viales críticos en Puno
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-zinc-500">
                <th className="py-2.5 pr-4 font-medium">Corredor vial</th>
                <th className="py-2.5 pr-4 font-medium">Rol urbano</th>
                <th className="py-2.5 pr-4 font-medium">LOS punta</th>
                <th className="py-2.5 pr-4 font-medium">Velocidad pico</th>
                <th className="py-2.5 pr-4 font-medium">Factor principal</th>
                <th className="py-2.5 font-medium">Corredor de descarga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {CORRIDOR_BENCHMARKS.map((row) => (
                <tr key={row.name} className="text-zinc-300 transition-colors hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-4 font-semibold text-zinc-100">{row.name}</td>
                  <td className="py-3.5 pr-4 text-zinc-400">{row.role}</td>
                  <td className="py-3.5 pr-4 font-mono font-semibold text-[#deb578]">
                    {row.peakLos}
                  </td>
                  <td className="py-3.5 pr-4 font-mono tabular-nums">{row.avgPeakSpeed}</td>
                  <td className="py-3.5 pr-4 text-zinc-400">{row.mainTrigger}</td>
                  <td className="py-3.5 text-[#a6c4e2]">{row.reliefRoute}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
