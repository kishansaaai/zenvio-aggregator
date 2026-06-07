const PRIME_API_KEY = "prime_key_999";
const SIMULATE_PRIME_OUTAGE = process.env.SIMULATE_PRIME_OUTAGE !== "false";

function callPrimeDeliverAPI(payload) {
  console.log("[PrimeDeliver] Sending request:", payload);
  console.log("[PrimeDeliver] Auth Header:", `x-api-key: ${PRIME_API_KEY}`);

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (SIMULATE_PRIME_OUTAGE) {
        const err = new Error("PrimeDeliver responded with 500 Internal Server Error");
        err.statusCode = 500;
        return reject(err);
      }
      resolve({ status: "created", waybill_id: "PD-776655" });
    }, 100);
  });
}

async function bookWithPrimeDeliver(internalRequest) {
  const { package_weight_kg, destination_city } = internalRequest;

  const primePayload = {
    pkg_weight_g: package_weight_kg * 1000,
    drop_location: destination_city,
  };

  const rawResponse = await callPrimeDeliverAPI(primePayload);

  return {
    internal_tracking_id: rawResponse.waybill_id,
  };
}

module.exports = { bookWithPrimeDeliver, SIMULATE_PRIME_OUTAGE };
