const express = require("express");
const router = express.Router();

const { bookWithSwiftLogistics } = require("../adapters/swiftLogisticsAdapter");
const { bookWithPrimeDeliver } = require("../adapters/primeDeliverAdapter");

const PARTNER_ADAPTERS = {
  SwiftLogistics: bookWithSwiftLogistics,
  PrimeDeliver: bookWithPrimeDeliver,
};

router.post("/book", async (req, res) => {
  const { partner_name, package_weight_kg, destination_city } = req.body;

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

  try {
    console.log(`\n[Router] Booking delivery via ${partner_name}...`);

    const result = await adapterFn({ package_weight_kg, destination_city });

    return res.status(200).json({
      status: "SUCCESS",
      internal_tracking_id: result.internal_tracking_id,
      partner_used: partner_name,
    });

  } catch (err) {
    console.error(`[Router] Partner "${partner_name}" failed:`, err.message);

    return res.status(400).json({
      status: "FAILED",
      reason: "Partner API is currently unreachable.",
    });
  }
});

module.exports = router;
