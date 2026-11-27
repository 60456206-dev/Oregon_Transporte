"use client";

import React, { useState } from "react";
import { CalendarDays, Database, Map, Presentation, Radio } from "lucide-react";
import DataStudioView from "@/components/DataStudioView";
import PresentationDeckView from "@/components/PresentationDeckView";
import ScheduleView from "@/components/ScheduleView";
import SimulationWorkspace from "@/components/SimulationWorkspace";
import { useTrafficWorkbench } from "@/hooks/useTrafficWorkbench";
import { APP_BRAND } from "@/lib/brand";

type WorkspaceTab = "simulacion" | "cronograma" | "datos" | "presentacion";

export default function TrafficAppShell() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("simulacion");
  const workbench = useTrafficWorkbench();

  const handleSimulateFromSchedule = (eventId: string) => {
    workbench.applyEventPreset(eventId);
    setActiveTab("simulacion");
  };

  const navItems: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "simulacion", label: "Simulación", icon: Map },
    { id: "cronograma", label: "Cronograma Puno", icon: CalendarDays },
    { id: "datos", label: "Ingresar datos", icon: Database },
    { id: "presentacion", label: "Presentación", icon: Presentation },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#f4f4f5]">
      {/* Mobbin-style Clean Obsidian Top Bar with Pill Navigation */}
      <header className="sticky top-0 z-40 flex h-[60px] items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0a0a0b]/90 px-4 backdrop-blur-xl sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.1] bg-[#16161a] text-zinc-100">
            <Radio className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                {APP_BRAND.workingName}
              </span>
              {APP_BRAND.isNamePending && (
                <span className="hidden rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-400 sm:inline">
                  {APP_BRAND.pendingTag}
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-zinc-500 md:block">
              {APP_BRAND.city} · {APP_BRAND.elevation}
            </p>
          </div>
        </div>

        {/* Centered Floating Pill Nav (Signature Mobbin Craft) */}
        <nav
          className="flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-[#141417] p-1"
          aria-label="Navegación principal"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-[#f4f4f5] text-[#09090b] shadow-sm"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quiet Status Readout */}
        <div className="hidden items-center gap-2 rounded-full border border-white/[0.07] bg-[#121214] px-3 py-1.5 font-mono text-[11px] text-zinc-300 xl:flex tabular-nums">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              workbench.simulation.metrics.congestedEdgeCount > 0
                ? "bg-[#c89452]"
                : "bg-[#589c78]"
            }`}
          />
          <span>{workbench.simulation.metrics.redirectedRoutesCount} desvíos activos</span>
        </div>
      </header>

      <main>
        {activeTab === "simulacion" && (
          <SimulationWorkspace
            simulation={workbench.simulation}
            config={workbench.config}
            scheduleEvents={workbench.scheduleEvents}
            incidents={workbench.incidents}
            onUpdateConfig={workbench.updateConfig}
            onApplyEventPreset={workbench.applyEventPreset}
            onQuickInjectIncident={workbench.quickInjectIncident}
            onRemoveIncident={workbench.deleteIncident}
            onOpenDataStudio={() => setActiveTab("datos")}
          />
        )}

        {activeTab === "cronograma" && (
          <ScheduleView
            events={workbench.scheduleEvents}
            onSimulateEvent={handleSimulateFromSchedule}
          />
        )}

        {activeTab === "datos" && (
          <DataStudioView
            routes={workbench.routes}
            incidents={workbench.incidents}
            scheduleEvents={workbench.scheduleEvents}
            onAddIncident={workbench.addIncident}
            onToggleIncident={workbench.toggleIncident}
            onDeleteIncident={workbench.deleteIncident}
            onAddRoute={workbench.addRoute}
            onDeleteRoute={workbench.deleteRoute}
            onAddScheduleEvent={workbench.addScheduleEvent}
            onDeleteScheduleEvent={workbench.deleteScheduleEvent}
            onResetAllData={workbench.resetAllData}
            onImportJson={workbench.importJson}
            onGoToSimulation={() => setActiveTab("simulacion")}
          />
        )}

        {activeTab === "presentacion" && (
          <PresentationDeckView
            simulation={workbench.simulation}
            onJumpToSimulation={() => setActiveTab("simulacion")}
          />
        )}
      </main>
    </div>
  );
}
