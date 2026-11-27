"use client";

import React from "react";
import { ExternalLink, MapPin, Navigation } from "lucide-react";
import { getRouteClassLabel } from "@/lib/formatters";
import { getNodeName } from "@/lib/routingEngine";
import { RouteSimulationResult } from "@/types/traffic";

interface RouteDecisionCardProps {
  route: RouteSimulationResult;
}

export default function RouteDecisionCard({ route }: RouteDecisionCardProps) {
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#16161a] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white/[0.08] px-2 py-0.5 font-mono text-xs font-semibold text-zinc-100">
              {route.rtuCode}
            </span>
            <span className="text-xs font-semibold text-zinc-100">
              {route.companyName}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            {getRouteClassLabel(route.routeClass)}
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            route.wasRedirected
              ? "border-[#739cc7]/40 bg-[#739cc7]/15 text-[#b5cfe8]"
              : "border-white/[0.08] bg-white/[0.05] text-zinc-300"
          }`}
        >
          {route.wasRedirected ? "Redirigida" : "Ruta base"}
        </span>
      </div>

      <p className="mt-3 rounded-xl border border-white/[0.06] bg-[#101013] p-2.5 text-xs leading-relaxed text-zinc-300">
        {route.decisionExplanation}
      </p>

      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
        <div className="rounded-xl border border-white/[0.06] bg-[#101013] p-2.5">
          <span className="block font-sans text-[10px] text-zinc-500">
            Tiempo antes
          </span>
          <span className="font-semibold text-[#e3868d]">
            {route.originalTimeMin} min
          </span>
          <span className="block text-[10px] text-zinc-500">
            {route.originalDistanceKm} km
          </span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#101013] p-2.5">
          <span className="block font-sans text-[10px] text-zinc-500">
            Tiempo ahora
          </span>
          <span className="font-semibold text-zinc-100">
            {route.activeTimeMin} min
          </span>
          <span className="block text-[10px] text-zinc-500">
            {route.activeDistanceKm} km
          </span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#101013] p-2.5">
          <span className="block font-sans text-[10px] text-zinc-500">
            Ahorro neto
          </span>
          <span
            className={`font-semibold ${
              route.timeSavedMin > 0 ? "text-[#8cc4a6]" : "text-zinc-400"
            }`}
          >
            {route.timeSavedMin > 0 ? `-${route.timeSavedMin} min` : "0.0 min"}
          </span>
          <span className="block text-[10px] text-zinc-500">
            {route.activeAvgSpeedKmh} km/h
          </span>
        </div>
      </div>

      {/* Real Street-by-Street Corridor Itinerary */}
      {route.activeStreets.length > 0 && (
        <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#101013] p-2.5">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-200">
            <Navigation className="h-3 w-3 text-[#739cc7]" />
            {route.wasRedirected
              ? "Recorrido real redirigido (vías vehiculares):"
              : "Recorrido real por vías de Puno:"}
          </span>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
            {route.activeStreets.join(" → ")}
          </p>

          {route.wasRedirected && route.originalStreets.length > 0 && (
            <div className="mt-2 border-t border-white/[0.06] pt-1.5">
              <span className="block text-[10px] font-medium text-[#e3868d]">
                Ruta habitual evitada:
              </span>
              <p className="mt-0.5 text-[10px] leading-relaxed text-zinc-500">
                {route.originalStreets.join(" → ")}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-3">
        <span className="flex items-center gap-1 text-[11px] font-medium text-zinc-400">
          <MapPin className="h-3 w-3 text-[#c89452]" />
          Paradas obligatorias respetadas:
        </span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <span className="rounded-md border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200">
            Origen: {getNodeName(route.originNodeId)}
          </span>
          {route.mandatoryStops.length > 0 ? (
            route.mandatoryStops.map((stopId) => (
              <span
                key={stopId}
                className="rounded-md border border-[#c89452]/35 bg-[#c89452]/12 px-2 py-0.5 text-[11px] text-[#e0b77c]"
              >
                {getNodeName(stopId)}
              </span>
            ))
          ) : (
            <span className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400">
              Expresa (sin paradas céntricas)
            </span>
          )}
          <span className="rounded-md border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200">
            Destino: {getNodeName(route.destinationNodeId)}
          </span>
        </div>
      </div>

      {/* Direct Google Maps Verification Links */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
        <a
          href={route.googleMapsActiveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#f4f4f5] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] transition-colors hover:bg-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {route.wasRedirected
            ? "Verificar desvío en Google Maps"
            : "Ver recorrido en Google Maps"}
        </a>
        {route.wasRedirected && (
          <a
            href={route.googleMapsOriginalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#101013] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-[#c4545c]/50 hover:text-[#e3868d]"
            title="Abrir la ruta original congestionada en Google Maps"
          >
            Original
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
