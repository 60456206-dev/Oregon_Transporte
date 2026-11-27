/**
 * End-to-end verification script for the Puno Traffic Simulation API & Algorithm.
 * Run against a live Next.js server: BASE_URL=http://127.0.0.1:3107 node scripts/verify-simulation.mjs
 */
import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";

async function run() {
  console.log(`Verifying Puno Traffic Management app at ${BASE_URL}...`);

  // 1. Verify SSR home page returns 200 and includes core Spanish UI shell
  const homeRes = await fetch(`${BASE_URL}/`);
  assert.equal(homeRes.status, 200, "Home page must return HTTP 200");
  const html = await homeRes.text();
  assert.ok(html.includes("PunoFlow"), "Rendered HTML should contain working app title");
  assert.ok(html.includes("Cronograma Puno"), "Rendered HTML should include Cronograma Puno nav");
  console.log("  [OK] GET / -> 200 with expected SSR markup");

  // 2. Verify GET /api/simulate (Feria Sabatina scenario)
  const simRes = await fetch(`${BASE_URL}/api/simulate`);
  assert.equal(simRes.status, 200, "GET /api/simulate must return HTTP 200");
  const simJson = await simRes.json();
  assert.equal(simJson.nodesCount, 32, "Expected 32 real Puno intersections");
  assert.ok(simJson.edgesCount >= 50, "Expected at least 50 Puno road segments");

  const sample = simJson.sampleSimulation;
  assert.ok(sample.metrics.redirectedRoutesCount > 0, "Feria Sabatina must trigger route redirections");
  assert.ok(
    sample.metrics.avgTravelTimeMin < sample.metrics.baselineAvgTravelTimeMin,
    `Algorithm should reduce avg travel time (${sample.metrics.avgTravelTimeMin} < ${sample.metrics.baselineAvgTravelTimeMin})`
  );

  const longRoute = sample.routeResults.find((r) => r.routeId === "rtu-12");
  const shortRoute = sample.routeResults.find((r) => r.routeId === "rtu-01");
  assert.ok(longRoute?.wasRedirected, "Long route RTU-12 should be redirected off Av. El Sol");
  assert.ok(
    longRoute?.activePath.some((n) => n.includes("costanera") || n.includes("circunvalacion")),
    `Long route RTU-12 should use peripheral bypass (got: ${longRoute?.activePath.join(" -> ")})`
  );
  assert.equal(
    shortRoute?.mandatoryStopsPreserved,
    true,
    "Short local route RTU-01 must preserve 100% of mandatory stops"
  );
  assert.ok(
    Array.isArray(longRoute?.activeStreets) && longRoute.activeStreets.length >= 3,
    "Routes must include real street-by-street Puno corridor names"
  );
  assert.ok(
    longRoute?.googleMapsActiveUrl?.startsWith("https://www.google.com/maps/dir/?api=1"),
    "Routes must generate valid Google Maps driving verification URLs"
  );
  assert.ok(
    sample.routeResults.every(
      (r) =>
        !r.activeStreets.some((s) => /^Jr\.\s*Lima$/i.test(s)) &&
        r.activeDistanceKm > 0 &&
        r.originalDistanceKm > 0
    ),
    "No route may traverse pedestrian-only Jr. Lima and all must have positive real road distance"
  );
  console.log(
    `  [OK] Feria Sabatina: avg time ${sample.metrics.baselineAvgTravelTimeMin} -> ${sample.metrics.avgTravelTimeMin} min (-${sample.metrics.pctTimeReduction}%), ${sample.metrics.redirectedRoutesCount}/${sample.metrics.totalRoutesCount} routes redirected`
  );
  console.log(
    `  [OK] RTU-12 real bypass (${longRoute.activeDistanceKm} km): ${longRoute.activeStreets.join(" -> ")}`
  );

  // 3. Verify POST /api/simulate (Virgen de la Candelaria + Custom Combi)
  const candelariaRes = await fetch(`${BASE_URL}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      config: {
        hour: 11,
        dayType: "laborable",
        selectedEventId: "evt-candelaria-febrero",
        rainActive: true,
        fleetMultiplier: 1.15,
        detectionThreshold: 0.78,
        algorithmEnabled: true,
      },
      incidents: [
        {
          id: "c1",
          edgeId: "e_union_bolivar",
          title: "Gran Parada Candelaria",
          cause: "festividad_pasacalle",
          severity: 1,
          isClosed: true,
          startHour: 6,
          endHour: 22,
          active: true,
        },
        {
          id: "c2",
          edgeId: "e_bellavista_estadio",
          title: "Estadio Torres Belón cerrado",
          cause: "festividad_pasacalle",
          severity: 1,
          isClosed: true,
          startHour: 6,
          endHour: 22,
          active: true,
        },
      ],
    }),
  });
  assert.equal(candelariaRes.status, 200, "POST /api/simulate must return HTTP 200");
  const candData = await candelariaRes.json();
  assert.ok(
    candData.metrics.avgTravelTimeMin < candData.metrics.baselineAvgTravelTimeMin,
    "Candelaria scenario must show strictly lower travel time with algorithm ON"
  );
  assert.ok(candData.alerts.length >= 2, "Candelaria must generate congestion detection alerts");
  console.log(
    `  [OK] Virgen de la Candelaria: avg time ${candData.metrics.baselineAvgTravelTimeMin} -> ${candData.metrics.avgTravelTimeMin} min (-${candData.metrics.pctTimeReduction}%), alerts=${candData.alerts.length}`
  );

  // 4. Verify validation error on malformed payload
  const badRes = await fetch(`${BASE_URL}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config: { invalid: true } }),
  });
  assert.equal(badRes.status, 400, "Malformed payload must return HTTP 400");
  console.log("  [OK] POST /api/simulate rejects invalid config with HTTP 400");

  console.log("All Puno traffic simulation verification checks passed!");
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
