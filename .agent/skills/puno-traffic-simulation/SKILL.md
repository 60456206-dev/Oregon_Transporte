---
name: puno-traffic-simulation
description: >-
  Domain skill for urban traffic simulation, congestion detection, and differentiated
  stop-aware rerouting of vehículos menores (combis y colectivos) in Puno, Peru.
  Use when designing or modifying the road network graph, BPR delay formulas,
  historical Puno traffic schedule, or vehicle redirection simulation engine.
---

# Puno Urban Traffic Simulation & Differentiated Rerouting

## Core Problem Model
Puno's historic urban core features narrow colonial streets (`Jr. Lima`, `Jr. Tacna`, `Jr. Lampa`, `Jr. Deza`) coupled with high concentration of M2 public transit vehicles (*combis* and *colectivos* — ~45–48 formal companies, 50+ RTU routes, ~15% informal overlap). Congestion spikes predictably on recurring weekly markets (*Feria Sabatina* on Av. El Sol / Av. Titicaca), academic peak hours (>19,000 UNA Puno students), rainy season aniegos (Dec–Mar), and major civic/folkloric closures (*Virgen de la Candelaria*, *Aniversario de Puno*, *Todos los Santos*).

## Road Network & BPR Delay Engine
1. Represent Puno's road network as a weighted spatial graph $G = (V, E)$ using real WGS84 coordinates around Lake Titicaca (`-15.81` to `-15.88`, `-70.04` to `-69.97`).
2. Classify every edge into 4 road hierarchies:
   - `arterial_periferica`: Av. Costanera, Av. Circunvalación Norte/Sur (bypass corridors for long routes)
   - `corredor_estructurador`: Av. Simón Bolívar, Av. El Sol, Av. El Ejército (major transit spines)
   - `via_colectora`: Av. La Torre, Av. Floral, Av. Sesquicentenario, Av. Laykakota
   - `calle_centrica`: Jr. Tacna, Jr. Lampa, Jr. Deza, Jr. Puno, Jr. Arequipa (historic center)
3. Compute segment travel time with the calibrated Bureau of Public Roads (BPR) function:
   $$T_e = T_{0,e} \cdot \left(1 + \alpha_h \left(\frac{V_e}{C_e}\right)^{\beta_h}\right)$$
   where $\alpha_h, \beta_h$ reflect Puno street friction (higher on narrow downtown streets and during rainfall).
4. Map saturation ratio $r_e = V_e / C_e$ to HCM Level of Service (LOS A–F):
   - `A` (<0.35), `B` (0.35–0.54), `C` (0.55–0.69), `D` (0.70–0.84), `E` (0.85–0.99), `F` (≥1.00 or blocked).

## Stop-Aware & Route-Length Differentiated Rerouting
When congestion detection flags any edge $e$ with $r_e \ge \tau_{\text{detect}}$ (default `0.78`) or an active closure:
1. **Long / Express Routes (`ruta_larga`)**: Penalize inner-city edges (`calle_centrica` × 2.8, congested `corredor_estructurador` × 2.0) and prioritize peripheral bypasses (`Av. Costanera`, `Av. Circunvalación`, `Av. Sesquicentenario`), visiting only mandatory peripheral/hub stops.
2. **Intermediate Corridor Routes (`ruta_intermedia`)**: Compute piecewise Dijkstra across mandatory intermediate hubs (`UNA Puno`, `Terminal Terrestre`, `Hospital`, `Mercado Laykakota`), dynamically shifting to parallel arterial spines (`Av. Simón Bolívar`, `Av. Costanera`, `Av. El Ejército`).
3. **Short / Local Stop Routes (`ruta_corta`)**: Preserve all required local stops ($O \to s_1 \to s_2 \to \dots \to D$) while locally bypassing congested/closed blocks via adjacent collectors (`Av. La Torre`, `Jr. Deza`, `Jr. Tacna`).
4. **Iterative Load Spreading**: Increment simulated virtual flow along assigned alternate paths as each route is optimized so rerouted fleets balance across multiple corridors rather than creating a secondary bottleneck.

## Simulation UI Requirements
- Always allow live user data insertion (new congestion events/closures, custom calendar dates, new combi routes with custom stops & trip class).
- Display side-by-side Original vs. Redirected route paths, step-by-step detection logs, and concrete KPIs (time saved, avg speed gain, LOS recovery, affected stops).
