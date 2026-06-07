/**
 * Global Error Handler Middleware
 *
 * Catches any unhandled errors that propagate through Express routes and
 * returns a clean, unified error response. This prevents the server from
 * crashing on unexpected runtime errors.
 */

// eslint-disable-next-line no-unused-vars
function globalErrorHandler(err, req, res, next) {
  console.error("[GlobalErrorHandler] Unhandled error:", err.message);

  // Never expose internal stack traces to the client
  return res.status(500).json({
    status: "FAILED",
    reason: "An unexpected internal error occurred.",
  });
}

module.exports = { globalErrorHandler };
