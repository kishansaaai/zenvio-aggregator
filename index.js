const express = require("express");
const deliveriesRouter = require("./src/routes/deliveries");
const { globalErrorHandler } = require("./src/middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/api/deliveries", deliveriesRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use(globalErrorHandler);

app.listen(PORT, () => {
  console.log(`\n🚀 Zenvio Aggregation Layer running on http://localhost:${PORT}`);
  console.log(`   POST /api/deliveries/book\n`);
});

module.exports = app;
