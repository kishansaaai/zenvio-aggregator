# Zenvio — Delivery Aggregation Layer

A clean **Adapter Pattern** implementation in Node.js + Express that exposes a single unified booking endpoint to the frontend, while transparently translating requests for two completely different third-party delivery partners.

---

## Folder Structure

```
zenvio-aggregator/
├── index.js                          # App entry point — boots Express server
├── package.json
├── README.md
└── src/
    ├── adapters/
    │   ├── swiftLogisticsAdapter.js  # Translates to/from SwiftLogistics API
    │   └── primeDeliverAdapter.js    # Translates to/from PrimeDeliver API
    ├── routes/
    │   └── deliveries.js             # POST /api/deliveries/book — universal endpoint
    └── middleware/
        └── errorHandler.js           # Global Express error handler
```

### Why this structure?

| Layer | Responsibility |
|---|---|
| `routes/deliveries.js` | Validates input, selects the right adapter, returns normalized response |
| `adapters/*` | Each adapter handles **one** partner: translates payload, injects auth, normalizes response |
| `middleware/errorHandler.js` | Last-resort safety net for unexpected runtime errors |

---

## Setup & Run

```bash
# Install dependencies
npm install

# Start the server (default: port 3000)
npm start
```

Server starts on **http://localhost:3000**

---

## Automated Tests

This project includes a fully automated integration test suite that leverages Node.js's native test runner (no third-party testing framework dependencies required!). The tests automatically simulate both success and outage scenarios across the adapters and validation rules.

To run the automated tests:
```bash
npm test
```

---

## How to Test Manually

### Task 1 & 2 — Book via SwiftLogistics (success)

```bash
curl -X POST http://localhost:3000/api/deliveries/book \
  -H "Content-Type: application/json" \
  -d '{
    "partner_name": "SwiftLogistics",
    "package_weight_kg": 4.5,
    "destination_city": "Mumbai"
  }'
```

**Expected response:**
```json
{
  "status": "SUCCESS",
  "internal_tracking_id": "SWIFT-9988",
  "partner_used": "SwiftLogistics"
}
```

---

### Task 1 & 2 — Book via PrimeDeliver (with outage simulation active)

```bash
curl -X POST http://localhost:3000/api/deliveries/book \
  -H "Content-Type: application/json" \
  -d '{
    "partner_name": "PrimeDeliver",
    "package_weight_kg": 4.5,
    "destination_city": "Mumbai"
  }'
```

**Expected response (Task 3 — outage active):**
```json
{
  "status": "FAILED",
  "reason": "Partner API is currently unreachable."
}
```

**To test PrimeDeliver's SUCCESS path**, open `src/adapters/primeDeliverAdapter.js` and set:
```js
const SIMULATE_PRIME_OUTAGE = false;
```

Then re-run the curl above. Expected response:
```json
{
  "status": "SUCCESS",
  "internal_tracking_id": "PD-776655",
  "partner_used": "PrimeDeliver"
}
```

---

### Task 3 — Edge Cases

**Unknown partner:**
```bash
curl -X POST http://localhost:3000/api/deliveries/book \
  -H "Content-Type: application/json" \
  -d '{ "partner_name": "FakePartner", "package_weight_kg": 2, "destination_city": "Delhi" }'
```
```json
{ "status": "FAILED", "reason": "Unknown partner: \"FakePartner\". Supported partners: SwiftLogistics, PrimeDeliver." }
```

**Missing fields:**
```bash
curl -X POST http://localhost:3000/api/deliveries/book \
  -H "Content-Type: application/json" \
  -d '{ "partner_name": "SwiftLogistics" }'
```
```json
{ "status": "FAILED", "reason": "Missing required fields: partner_name, package_weight_kg, destination_city." }
```

---

## Design Decisions

- **Adapter Pattern**: Each partner lives in its own file and is completely isolated. Adding a third partner (e.g., `ZoomShip`) means creating one new adapter file and adding one line to the `PARTNER_ADAPTERS` map in `routes/deliveries.js` — zero changes elsewhere.
- **Error boundary at the route layer**: Partner errors are caught in the route, not the adapters. Adapters are kept pure (translate + call). The route owns the normalized error contract with the frontend.
- **`SIMULATE_PRIME_OUTAGE` flag**: A single boolean in the adapter makes it trivial to toggle between the success and failure paths during review/testing without any code restructuring.

---

## How to Submit (GitHub Setup)

Since this project has been fully initialized with Git, you can push it to your GitHub account to obtain the submission link:

1. **Create a new empty repository** on GitHub (do not initialize with README, `.gitignore`, or license).
2. **Link and push your local repository** to GitHub by running the following commands in your terminal:
   ```bash
   # Add your GitHub repository as remote
   git remote add origin <YOUR_GITHUB_REPO_URL>
   
   # Rename default branch to main (if not already)
   git branch -M main
   
   # Push your code to GitHub
   git push -u origin main
   ```

