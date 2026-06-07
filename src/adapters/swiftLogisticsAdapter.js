/**
 * SwiftLogistics Adapter
 *
 * Translates our internal booking request into SwiftLogistics' API format,
 * injects their required auth header, and normalizes their response.
 */

const SWIFT_AUTH_HEADER = "Bearer swift_token_123";

/**
 * Simulates an HTTP POST to SwiftLogistics' booking endpoint.
 * @param {object} payload - SwiftLogistics-formatted payload
 * @returns {Promise<object>} - Raw mock response from SwiftLogistics
 */
function callSwiftLogisticsAPI(payload) {
  console.log("[SwiftLogistics] Sending request:", payload);
  console.log("[SwiftLogistics] Auth Header:", `Authorization: ${SWIFT_AUTH_HEADER}`);

  // Mock: simulate a ~100ms network round-trip
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ msg: "ok", tracking_number: "SWIFT-9988" });
    }, 100);
  });
}

/**
 * Main adapter function.
 * Accepts our internal standard request and returns a normalized booking result.
 *
 * @param {object} internalRequest - { package_weight_kg, destination_city }
 * @returns {Promise<{ internal_tracking_id: string }>}
 */
async function bookWithSwiftLogistics(internalRequest) {
  const { package_weight_kg, destination_city } = internalRequest;

  // --- TRANSLATE: internal → SwiftLogistics format ---
  const swiftPayload = {
    weight: package_weight_kg,   // SwiftLogistics wants kg directly
    city: destination_city,
  };

  const rawResponse = await callSwiftLogisticsAPI(swiftPayload);

  // --- NORMALIZE: SwiftLogistics response → internal format ---
  return {
    internal_tracking_id: rawResponse.tracking_number,
  };
}

module.exports = { bookWithSwiftLogistics };
