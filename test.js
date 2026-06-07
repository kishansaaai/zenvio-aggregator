const test = require("node:test");
const assert = require("node:assert");
const { spawn } = require("child_process");

const PORT = 3005;
const BASE_URL = `http://localhost:${PORT}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(retries = 15) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return;
    } catch (e) {
    }
    await sleep(150);
  }
  throw new Error("Test server failed to start.");
}

function startServer(envOverrides = {}) {
  const server = spawn("node", ["index.js"], {
    env: {
      ...process.env,
      PORT: PORT.toString(),
      ...envOverrides,
    },
  });

  server.stderr.on("data", (data) => {
    console.error(`[Server Stderr]: ${data}`);
  });

  return server;
}

test("Delivery Aggregator Suite", async (t) => {
  let serverProcess;

  t.afterEach(() => {
    if (serverProcess) {
      serverProcess.kill();
      serverProcess = null;
    }
  });

  await t.test("Scenario A: Default Outage Simulation (PrimeDeliver Down, SwiftLogistics Up)", async () => {
    serverProcess = startServer({ SIMULATE_PRIME_OUTAGE: "true" });
    await waitForServer();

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
