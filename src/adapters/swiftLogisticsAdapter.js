const SWIFT_AUTH_HEADER = "Bearer swift_token_123";

function callSwiftLogisticsAPI(payload) {
  console.log("[SwiftLogistics] Sending request:", payload);
  console.log("[SwiftLogistics] Auth Header:", `Authorization: ${SWIFT_AUTH_HEADER}`);

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ msg: "ok", tracking_number: "SWIFT-9988" });
    }, 100);
  });
}

async function bookWithSwiftLogistics(internalRequest) {
  const { package_weight_kg, destination_city } = internalRequest;

  const swiftPayload = {
    weight: package_weight_kg,
    city: destination_city,
  };

  const rawResponse = await callSwiftLogisticsAPI(swiftPayload);

  return {
    internal_tracking_id: rawResponse.tracking_number,
  };
}

module.exports = { bookWithSwiftLogistics };
