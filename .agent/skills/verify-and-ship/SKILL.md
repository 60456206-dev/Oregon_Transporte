---
name: verify-and-ship
description: >-
  End-to-end verification runbook for TypeScript, Next.js production builds,
  algorithm integrity tests, and runtime HTTP/UI smoke checks before finishing work.
---

# Verify and Ship Runbook

## Mandatory Checks Before Declaring Done
1. **Type Safety & Production Build**:
   Run `npm run verify` (`npx tsc --noEmit && npm run build`) and confirm exit code `0` with zero TypeScript or Next.js bundler errors.
2. **Algorithm Sanity Verification**:
   Confirm that under high congestion on `Av. El Sol` / `Jr. Lima` (e.g., *Feria Sabatina* or *Virgen de la Candelaria*):
   - `ruta_larga` vehicles redirect to peripheral corridors (`Av. Costanera` / `Av. Circunvalación`)
   - `ruta_corta` vehicles preserve mandatory local stops while detouring around blocked blocks
   - Average travel time and network saturation strictly improve after rerouting.
3. **Runtime Smoke Test**:
   Start the built Next.js server (`npm run start`) on a local port and verify HTTP `200` on `/` and `/api/*` endpoints, checking server logs for hydration or runtime exceptions.
4. **Repository Hygiene**:
   Ensure `.gitignore` excludes `node_modules/`, `.next/`, and `.env*` so build artifacts never pollute commits.
