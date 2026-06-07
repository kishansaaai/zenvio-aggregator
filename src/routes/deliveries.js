/**
 * POST /api/deliveries/book
 *
 * The single, universal booking endpoint exposed to the frontend.
 * It validates the incoming request, selects the right adapter based on
 * `partner_name`, and always returns a normalized response structure.
 */

const express = require("express");
const router = express.Router();

const { bookWithSwiftLogistics } = require("../adapters/swiftLogisticsAdapter");
const { bookWithPrimeDeliver } = require("../adapters/primeDeliverAdapter");

// Map of supported partner names → their adapter functions
const PARTNER_ADAPTERS = {
  SwiftLogistics: bookWithSwiftLogistics,
  PrimeDeliver: bookWithPrimeDeliver,
};

router.post("/book", async (req, res) => {
  const { partner_name, package_weight_kg, destination_city } = req.body;

  // ── Input Validation ──────────────────────────────────────────────────────
  if (!partner_name || !package_weight_kg || !destination_city) {
    return res.status(400).json({
      status: "FAILED",
      reason: "Missing required fields: partner_name, package_weight_kg, destination_city.",
    });
  }

  if (typeof package_weight_kg !== "number" || package_weight_kg <= 0) {
    return res.status(400).json({
      status: "FAILED",
      reason: "package_weight_kg must be a positive number.",
    });
  }

  const adapterFn = PARTNER_ADAPTERS[partner_name];
  if (!adapterFn) {
    return res.status(400).json({
      status: "FAILED",
      reason: `Unknown partner: "${partner_name}". Supported partners: ${Object.keys(PARTNER_ADAPTERS).join(", ")}.`,
    });
  }

  // ── Dispatch to the correct adapter ──────────────────────────────────────
  try {
    console.log(`\n[Router] Booking delivery via ${partner_name}...`);

    const result = await adapterFn({ package_weight_kg, destination_city });

    // ── Normalized SUCCESS response ───────────────────────────────────────
    return res.status(200).json({
      status: "SUCCESS",
      internal_tracking_id: result.internal_tracking_id,
      partner_used: partner_name,
    });

  } catch (err) {
    // ── Catch partner-level failures (Task 3) ────────────────────────────
    console.error(`[Router] Partner "${partner_name}" failed:`, err.message);

    return res.status(400).json({
      status: "FAILED",
      reason: "Partner API is currently unreachable.",
    });
  }
});

module.exports = router;
