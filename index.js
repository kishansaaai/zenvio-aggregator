/**
 * Zenvio Aggregation Layer — Entry Point
 *
 * Sets up the Express application, mounts routes, and starts the server.
 */

const express = require("express");
const deliveriesRouter = require("./src/routes/deliveries");
const { globalErrorHandler } = require("./src/middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/deliveries", deliveriesRouter);

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

// ── Global Error Handler (must be last) ─────────────────────────────────────
app.use(globalErrorHandler);

// ── Start Server ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Zenvio Aggregation Layer running on http://localhost:${PORT}`);
  console.log(`   POST /api/deliveries/book\n`);
});

module.exports = app; // exported for testing
