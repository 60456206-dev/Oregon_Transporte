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
  academico: "Calendario escolar / UNA",
  climatico: "Climático / Comercial",
  civico: "Cívico / Desfiles",
};

const CATEGORY_STYLES: Record<HistoricalCalendarEvent["category"], string> = {
  festividad: "border-rose-500/35 bg-rose-500/15 text-rose-200",
  feria_recurrente: "border-amber-500/35 bg-amber-500/15 text-amber-200",
  academico: "border-cyan-500/35 bg-cyan-500/15 text-cyan-200",
  climatico: "border-sky-500/35 bg-sky-500/15 text-sky-200",
  civico: "border-purple-500/35 bg-purple-500/15 text-purple-200",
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

  // Compute monthly intensity summary for the 12-month heatmap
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header Summary */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1d314b] pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Cronograma histórico de congestión vehicular en Puno
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
            Calendario anual y horario basado en registros de la Municipalidad Provincial de Puno
            (MPP), estudios HCM/Synchro de la UNA Puno, calendarios festivos y temporada de lluvias
            altiplánicas. Selecciona cualquier fecha para cargarla en la simulación.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
          <div className="rounded-lg border border-[#1f3552] bg-[#0e1a2b] px-3 py-2">
            <span className="block text-slate-400">Empresas MPP</span>
            <span className="font-mono text-base font-bold text-white">45–48</span>
          </div>
          <div className="rounded-lg border border-[#1f3552] bg-[#0e1a2b] px-3 py-2">
            <span className="block text-slate-400">Rutas RTU</span>
            <span className="font-mono text-base font-bold text-cyan-300">+50</span>
          </div>
          <div className="rounded-lg border border-[#1f3552] bg-[#0e1a2b] px-3 py-2">
            <span className="block text-slate-400">Estudiantes UNA</span>
            <span className="font-mono text-base font-bold text-amber-300">&gt;19,000</span>
          </div>
        </div>
      </div>

      {/* Top Grid: 12-Month Risk Strip + Hourly Curve Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 12-Month Risk Calendar */}
        <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calendar className="h-4 w-4 text-cyan-400" />
              Mapa anual de intensidad vial (Puno)
            </h2>
            {selectedMonth !== null && (
              <button
                type="button"
                onClick={() => setSelectedMonth(null)}
                className="text-xs text-cyan-300 hover:underline"
              >
                Ver todo el año
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Haz clic en un mes para filtrar sus fechas críticas. Los íconos de lluvia indican
            temporada pluvial (Dic–Mar).
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {monthlyHeatmap.map((m) => {
              const isSelected = selectedMonth === m.month;
              const intensityClass =
                m.maxMultiplier >= 1.85
                  ? "border-rose-500/45 bg-rose-500/20 text-rose-100"
                  : m.maxMultiplier >= 1.5
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-100"
                    : m.maxMultiplier >= 1.3
                      ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-100"
                      : "border-[#1f3552] bg-[#091321] text-slate-300";

              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() =>
                    setSelectedMonth(isSelected ? null : m.month)
                  }
                  className={`rounded-lg border p-2.5 text-left transition-all ${intensityClass} ${
                    isSelected ? "ring-2 ring-cyan-400" : "hover:brightness-110"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{m.short}</span>
                    {m.isRainy && <CloudRain className="h-3.5 w-3.5 text-sky-300" />}
                  </div>
                  <div className="mt-2 font-mono text-sm font-bold tabular-nums">
                    {m.maxMultiplier.toFixed(2)}x
                  </div>
                  <div className="text-[10px] opacity-80">
                    {m.count > 0 ? `${m.count} evento(s)` : "Base + Sáb."}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hourly Demand Comparison Chart */}
        <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <TrendingUp className="h-4 w-4 text-cyan-400" />
                Curva horaria de saturación vehicular (05:00 – 22:00)
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Comparativa de demanda relativa: Día Laborable vs. Feria Sabatina vs. Virgen de la
                Candelaria.
              </p>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={PUNO_HOURLY_PROFILE}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradCand" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradSab" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradLab" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2f4a" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8ba2bd", fontSize: 11 }}
                  axisLine={{ stroke: "#223854" }}
                />
                <YAxis
                  tick={{ fill: "#8ba2bd", fontSize: 11 }}
                  axisLine={{ stroke: "#223854" }}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0c1828",
                    borderColor: "#284263",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${Math.round(value * 100)}%`, ""]}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="candelaria"
                  name="Candelaria (Feb)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  fill="url(#gradCand)"
                />
                <Area
                  type="monotone"
                  dataKey="sabado_feria"
                  name="Feria Sabatina"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#gradSab)"
                />
                <Area
                  type="monotone"
                  dataKey="laborable"
                  name="Día Laborable (Escolar/UNA)"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="url(#gradLab)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical Dates Filter & Timeline Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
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
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40"
                    : "bg-[#0e1a2b] text-slate-400 hover:text-slate-200"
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
              className="flex flex-col justify-between rounded-xl border border-[#1d314b] bg-[#0d1929] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[ev.category]}`}
                  >
                    {CATEGORY_LABELS[ev.category]}
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                    Demanda {ev.demandMultiplier.toFixed(2)}x
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-semibold text-white">{ev.title}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                    {ev.dateRangeLabel}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px]">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    {ev.peakHours}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  {ev.impactSummary}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ev.affectedCorridors.map((c) => (
                    <span
                      key={c}
                      className="flex items-center gap-1 rounded bg-[#14253b] px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      <MapPin className="h-2.5 w-2.5 text-rose-400" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#1c2f47] pt-3">
                <span className="max-w-[60%] truncate text-[11px] text-slate-400" title={ev.historicalBasis}>
                  {ev.historicalBasis}
                </span>
                <button
                  type="button"
                  onClick={() => onSimulateEvent(ev.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/35 hover:bg-cyan-500/25"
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
      <div className="rounded-xl border border-[#1d314b] bg-[#0d1929] p-5">
        <h2 className="text-sm font-semibold text-white">
          Diagnóstico histórico de corredores viales críticos en Puno
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#1d314b] text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Corredor vial</th>
                <th className="py-2.5 pr-4 font-medium">Rol urbano</th>
                <th className="py-2.5 pr-4 font-medium">LOS punta</th>
                <th className="py-2.5 pr-4 font-medium">Velocidad pico</th>
                <th className="py-2.5 pr-4 font-medium">Factor principal</th>
                <th className="py-2.5 font-medium">Corredor de descarga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17283e]">
              {CORRIDOR_BENCHMARKS.map((row) => (
                <tr key={row.name} className="text-slate-200">
                  <td className="py-3 pr-4 font-semibold text-white">{row.name}</td>
                  <td className="py-3 pr-4 text-slate-300">{row.role}</td>
                  <td className="py-3 pr-4 font-mono font-semibold text-amber-300">
                    {row.peakLos}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums">{row.avgPeakSpeed}</td>
                  <td className="py-3 pr-4 text-slate-300">{row.mainTrigger}</td>
                  <td className="py-3 text-cyan-300">{row.reliefRoute}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
