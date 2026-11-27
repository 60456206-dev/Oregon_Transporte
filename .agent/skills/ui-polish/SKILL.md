---
name: ui-polish
description: >-
  Craft and visual polish checklist for the Puno Urban Mobility web application.
  Use before finalizing any view, map HUD, chart, form, or presentation slide to
  ensure cohesive typography, high contrast, spatial clarity, and responsive layout.
---

# UI Polish & Visual Craft Checklist

## Aesthetic Direction — "Altiplano Civic Command"
- **Palette**: Deep slate-obsidian map canvas (`#090e1a` / `#0f172a`) paired with crisp alpine-lake cyan (`#06b6d4` / `#22d3ee`), solar Andean amber (`#f59e0b`), and semantic traffic telemetry (Emerald `#10b981` LOS A-B, Amber `#f59e0b` LOS C-D, Crimson `#ef4444` LOS E-F, Violet/Cyan `#38bdf8` Redirected Corridor).
- **Typography**: Distinctive geometric display font (`Space Grotesk` or `Outfit`) for headers and KPIs, clean `Plus Jakarta Sans` for UI copy, and `JetBrains Mono` for coordinates, RTU route codes, LOS badges, timestamps, and algorithm telemetry (`tabular-nums`).
- **Map-First Spatial Hierarchy**: Keep the Puno geospatial simulation viewport dominant (`>= 65%` of workspace area on desktop), with crisp translucent control surfaces (`backdrop-blur-md`) and zero visual clutter.

## Polish Verification Rules
1. Every numeric metric (speed, minutes, saturation %, vehicle counts) must use `tabular-nums` so live simulation updates never cause layout jitter.
2. All interactive states (hover, active route, selected congestion zone, play/pause simulation) must have clear visual feedback and accessible contrast (WCAG AA+).
3. Charts, calendar heatmaps, and tables must degrade gracefully on smaller viewports without horizontal page overflow.
4. Keep application branding centralized in `src/lib/brand.ts` so the final project name can be updated in one place once decided.
