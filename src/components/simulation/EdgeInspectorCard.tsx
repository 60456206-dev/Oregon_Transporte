"use client";

import React from "react";
import { X } from "lucide-react";
import { getHierarchyLabel, getLosBadgeClasses } from "@/lib/formatters";
import { EdgeTrafficState, RoadEdge, TrafficIncident } from "@/types/traffic";

interface EdgeInspectorCardProps {
  edgeMeta: RoadEdge;
  edgeState: EdgeTrafficState;
  edgeIncidents: TrafficIncident[];
  onClose: () => void;
  onInjectIncident: (edgeId: string, isClosed: boolean) => void;
  onRemoveIncident: (incidentId: string) => void;
}

export default function EdgeInspectorCard({
  edgeMeta,
  edgeState,
  edgeIncidents,
  onClose,
  onInjectIncident,
  onRemoveIncident,
}: EdgeInspectorCardProps) {
  return (
    <div className="absolute bottom-16 left-4 z-[500] w-80 rounded-2xl border border-white/[0.12] bg-[#141417]/95 p-4 shadow-2xl backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-zinc-100">{edgeMeta.streetName}</h4>
          <p className="text-xs text-zinc-400">
            {getHierarchyLabel(edgeMeta.hierarchy)} · {edgeMeta.lanes} carriles ·{" "}
            {edgeMeta.distanceKm} km reales
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-zinc-100"
          aria-label="Cerrar inspector de tramo"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {edgeMeta.osmStreets && edgeMeta.osmStreets.length > 0 && (
        <p className="mt-2.5 rounded-xl border border-white/[0.06] bg-[#0e0e11] px-2.5 py-1.5 text-[11px] text-zinc-300">
          <span className="font-medium text-zinc-500">Vías reales: </span>
          {edgeMeta.osmStreets.join(" → ")}
        </p>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0e0e11] p-2.5 font-mono text-xs tabular-nums">
        <div>
          <span className="block font-sans text-[10px] text-zinc-500">Nivel</span>
          <span
            className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold ${getLosBadgeClasses(edgeState.los)}`}
          >
            LOS {edgeState.los}
          </span>
        </div>
        <div>
          <span className="block font-sans text-[10px] text-zinc-500">Saturación</span>
          <span className="mt-1 block font-semibold text-zinc-100">
            {Math.round(edgeState.saturationRatio * 100)}%
          </span>
        </div>
        <div>
          <span className="block font-sans text-[10px] text-zinc-500">Velocidad</span>
          <span className="mt-1 block font-semibold text-zinc-100">
            {edgeState.currentSpeedKmh} km/h
          </span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between px-0.5 font-mono text-[11px] text-zinc-500 tabular-nums">
        <span>Flujo libre: {edgeState.freeFlowTimeMin} min</span>
        <span className="text-zinc-200">
          Tiempo actual: {edgeState.travelTimeMin} min
        </span>
      </div>

      {edgeIncidents.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {edgeIncidents.map((inc) => (
            <div
              key={inc.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#c2924e]/35 bg-[#c2924e]/12 px-2.5 py-1.5 text-xs text-[#deb578]"
            >
              <span className="truncate">{inc.title}</span>
              <button
                type="button"
                onClick={() => onRemoveIncident(inc.id)}
                className="shrink-0 text-[11px] text-[#e3868d] hover:underline"
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onInjectIncident(edgeMeta.id, false)}
          className="rounded-lg border border-[#c2924e]/40 bg-[#c2924e]/15 px-2.5 py-1.5 text-xs font-medium text-[#e0b77c] transition-colors hover:bg-[#c2924e]/25"
        >
          Simular congestión
        </button>
        <button
          type="button"
          onClick={() => onInjectIncident(edgeMeta.id, true)}
          className="rounded-lg border border-[#bd4f57]/45 bg-[#bd4f57]/18 px-2.5 py-1.5 text-xs font-medium text-[#e3868d] transition-colors hover:bg-[#bd4f57]/28"
        >
          Cerrar vía
        </button>
      </div>
    </div>
  );
}
