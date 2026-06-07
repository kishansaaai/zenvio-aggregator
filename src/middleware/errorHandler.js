function globalErrorHandler(err, req, res, next) {
  console.error("[GlobalErrorHandler] Unhandled error:", err.message);

  return res.status(500).json({
    status: "FAILED",
    reason: "An unexpected internal error occurred.",
  });
}

module.exports = { globalErrorHandler };
