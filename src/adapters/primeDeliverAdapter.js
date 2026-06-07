/**
 * PrimeDeliver Adapter
 *
 * Translates our internal booking request into PrimeDeliver's API format,
 * injects their required custom API-key header, and normalizes their response.
 *
 * Also simulates a 500 Internal Server Error (Task 3).
 */

const PRIME_API_KEY = "prime_key_999";

// ─── Toggle this flag to simulate PrimeDeliver being down (Task 3) ───────────
// Can also be controlled via SIMULATE_PRIME_OUTAGE env variable for testing.
const SIMULATE_PRIME_OUTAGE = process.env.SIMULATE_PRIME_OUTAGE !== "false";
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Simulates an HTTP POST to PrimeDeliver's booking endpoint.
 * @param {object} payload - PrimeDeliver-formatted payload
 * @returns {Promise<object>} - Raw mock response from PrimeDeliver
 */
function callPrimeDeliverAPI(payload) {
  console.log("[PrimeDeliver] Sending request:", payload);
  console.log("[PrimeDeliver] Auth Header:", `x-api-key: ${PRIME_API_KEY}`);

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (SIMULATE_PRIME_OUTAGE) {
        // Simulate a 500 from PrimeDeliver's server
        const err = new Error("PrimeDeliver responded with 500 Internal Server Error");
        err.statusCode = 500;
        return reject(err);
      }
      resolve({ status: "created", waybill_id: "PD-776655" });
    }, 100);
  });
}

/**
 * Main adapter function.
 * Accepts our internal standard request and returns a normalized booking result.
 *
 * @param {object} internalRequest - { package_weight_kg, destination_city }
 * @returns {Promise<{ internal_tracking_id: string }>}
 * @throws Will re-throw partner errors so the route layer can handle them uniformly.
 */
async function bookWithPrimeDeliver(internalRequest) {
  const { package_weight_kg, destination_city } = internalRequest;

  // --- TRANSLATE: internal → PrimeDeliver format ---
  const primePayload = {
    pkg_weight_g: package_weight_kg * 1000,  // PrimeDeliver wants grams
    drop_location: destination_city,          // PrimeDeliver uses a different key name
  };

  // Let any partner-level error bubble up; the route will catch it cleanly.
  const rawResponse = await callPrimeDeliverAPI(primePayload);

  // --- NORMALIZE: PrimeDeliver response → internal format ---
  return {
    internal_tracking_id: rawResponse.waybill_id,
  };
}

module.exports = { bookWithPrimeDeliver, SIMULATE_PRIME_OUTAGE };
