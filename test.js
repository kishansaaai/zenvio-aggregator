/**
 * Zenvio Aggregator — Automated Integration Tests
 *
 * Runs the Express server in a child process and runs assertions
 * against the live endpoints using Node's native test runner.
 */

const test = require("node:test");
const assert = require("node:assert");
const { spawn } = require("child_process");

const PORT = 3005; // Use a dedicated test port
const BASE_URL = `http://localhost:${PORT}`;

// Helper to wait
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper to poll /health until server is up
async function waitForServer(retries = 15) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return;
    } catch (e) {
      // Server not ready yet
    }
    await sleep(150);
  }
  throw new Error("Test server failed to start.");
}

// Helper to start the server with specific environment variables
function startServer(envOverrides = {}) {
  const server = spawn("node", ["index.js"], {
    env: {
      ...process.env,
      PORT: PORT.toString(),
      ...envOverrides,
    },
  });

  server.stdout.on("data", (data) => {
    // Uncomment for debugging server logs in tests
    // console.log(`[Server Stdout]: ${data}`);
  });

  server.stderr.on("data", (data) => {
    console.error(`[Server Stderr]: ${data}`);
  });

  return server;
}

// ─── Test Suite ─────────────────────────────────────────────────────────────

test("Delivery Aggregator Suite", async (t) => {
  let serverProcess;

  t.afterEach(() => {
    if (serverProcess) {
      serverProcess.kill();
      serverProcess = null;
    }
  });

  await t.test("Scenario A: Default Outage Simulation (PrimeDeliver Down, SwiftLogistics Up)", async () => {
    // Start server with SIMULATE_PRIME_OUTAGE=true
    serverProcess = startServer({ SIMULATE_PRIME_OUTAGE: "true" });
    await waitForServer();

    // 1. Test SwiftLogistics (Success)
    const swiftRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "SwiftLogistics",
        package_weight_kg: 4.5,
        destination_city: "Mumbai",
      }),
    });
    
    assert.strictEqual(swiftRes.status, 200);
    const swiftData = await swiftRes.json();
    assert.deepStrictEqual(swiftData, {
      status: "SUCCESS",
      internal_tracking_id: "SWIFT-9988",
      partner_used: "SwiftLogistics",
    });

    // 2. Test PrimeDeliver (Fails with outage)
    const primeRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "PrimeDeliver",
        package_weight_kg: 4.5,
        destination_city: "Mumbai",
      }),
    });

    assert.strictEqual(primeRes.status, 400);
    const primeData = await primeRes.json();
    assert.deepStrictEqual(primeData, {
      status: "FAILED",
      reason: "Partner API is currently unreachable.",
    });

    // 3. Test Invalid Partner Name
    const invalidPartnerRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "UnknownLogistics",
        package_weight_kg: 2,
        destination_city: "Delhi",
      }),
    });
    assert.strictEqual(invalidPartnerRes.status, 400);
    const invalidPartnerData = await invalidPartnerRes.json();
    assert.strictEqual(invalidPartnerData.status, "FAILED");
    assert.match(invalidPartnerData.reason, /Unknown partner/);

    // 4. Test Missing Fields
    const missingFieldsRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "SwiftLogistics",
      }),
    });
    assert.strictEqual(missingFieldsRes.status, 400);
    const missingFieldsData = await missingFieldsRes.json();
    assert.deepStrictEqual(missingFieldsData, {
      status: "FAILED",
      reason: "Missing required fields: partner_name, package_weight_kg, destination_city.",
    });

    // 5. Test Invalid Weight
    const invalidWeightRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "SwiftLogistics",
        package_weight_kg: -1.5,
        destination_city: "Mumbai",
      }),
    });
    assert.strictEqual(invalidWeightRes.status, 400);
    const invalidWeightData = await invalidWeightRes.json();
    assert.deepStrictEqual(invalidWeightData, {
      status: "FAILED",
      reason: "package_weight_kg must be a positive number.",
    });
  });

  await t.test("Scenario B: PrimeDeliver Online (Success path)", async () => {
    // Start server with SIMULATE_PRIME_OUTAGE=false
    serverProcess = startServer({ SIMULATE_PRIME_OUTAGE: "false" });
    await waitForServer();

    const primeRes = await fetch(`${BASE_URL}/api/deliveries/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner_name: "PrimeDeliver",
        package_weight_kg: 4.5,
        destination_city: "Mumbai",
      }),
    });

    assert.strictEqual(primeRes.status, 200);
    const primeData = await primeRes.json();
    assert.deepStrictEqual(primeData, {
      status: "SUCCESS",
      internal_tracking_id: "PD-776655",
      partner_used: "PrimeDeliver",
    });
  });
});
