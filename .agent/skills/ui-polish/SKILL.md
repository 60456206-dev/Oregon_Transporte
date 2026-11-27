---
name: ui-polish
description: >-
  Craft and visual polish checklist for the Puno Urban Mobility web application.
  Use before finalizing any view, map HUD, chart, form, or presentation slide to
  ensure cohesive typography, high contrast, spatial clarity, and responsive layout.
---

# UI Polish & Visual Craft Checklist

## Aesthetic Direction — "Mobbin Matte Obsidian Dark (Zero Neon)"
- **Surface Elevation Ladder**: Pure neutral charcoal/graphite layers (`#0A0A0B` base canvas, `#121214` primary surface, `#1A1A1E` elevated panel, `#0E0E10` sunken input/table) separated by crisp translucent hairlines (`rgba(255,255,255,0.07)` to `0.14`). Never use neon glows, glowing SVG drop shadows, or cyberpunk blue-black tints.
- **Monochrome Interactive Controls**: Primary actions use matte off-white (`#F4F4F5` with `#09090B` ink), pill-shaped navigation bars, and subtle zinc-hover surfaces (`#222227`).
- **Muted Architectural Telemetry**: Communicate traffic states with calm, desaturated pigments (Sage `#4D8F6E` LOS A–B, Olive `#93945F` LOS C, Warm Ochre `#C2924E` LOS D, Terracotta `#C4714D` LOS E, Matte Carmine `#BD4F57` LOS F / closed, Steel Blue `#739CC7` + Ivory trace for redirected corridors).
- **Typography**: `Plus Jakarta Sans` with tight editorial tracking for headings and crisp sentence-case copy; `JetBrains Mono` strictly for numeric KPIs, RTU route codes, LOS badges, and timestamps (`tabular-nums`).

## Polish Verification Rules
1. Every numeric metric (speed, minutes, saturation %, vehicle counts) must use `tabular-nums` so live simulation updates never cause layout jitter.
2. All interactive states (hover, active route, selected congestion zone, play/pause simulation) must have subtle luminance transitions and WCAG AA+ contrast.
3. Charts, calendar heatmaps, and tables must degrade gracefully on smaller viewports without horizontal page overflow.
4. Keep application branding centralized in `src/lib/brand.ts` so the final project name can be updated in one place once decided.
