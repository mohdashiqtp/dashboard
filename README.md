# Northstar — Service Operations Dashboard

A small full-stack operations dashboard for 30 days of service usage data across eight services. Built to help an operations lead quickly spot reliability, latency and spend issues.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). The API runs on http://localhost:4000.

## Other commands

```bash
npm test       # data-normalization tests
npm run build  # production frontend build
```

## API

- `GET /api/health` — health check
- `GET /api/services` — normalized service names
- `GET /api/quality` — data-quality summary
- `GET /api/metrics` — summary, per-service metrics and daily trend
- `GET /api/metrics?service=search&startDate=2026-10-10&endDate=2026-10-30`

## Data handling decisions

The source file in `data/service-usage.json` is preserved unchanged. The API applies a separate normalization layer:

1. Service names are trimmed and lowercased (`Payments-API` → `payments-api`).
2. Exact duplicate rows are removed (one duplicate exists on Oct 12).
3. Conflicting rows for the same normalized service and date are excluded from aggregates rather than guessing which row is correct. The Oct 19 `payments-api` collision is surfaced in the quality summary; the anomalous row is not silently reassigned to another service.
4. Negative-cost rows are excluded from cost and aggregate calculations.
5. Missing p95 latency values are omitted from latency averages, not converted to zero.
6. Missing service-days remain missing; no synthetic zero-usage rows are created.

The dashboard shows the quality counts and explains these rules. Service health thresholds are transparent heuristics: Critical above 2% error rate or 800 ms average daily p95; Watch above 1% or 400 ms; otherwise Healthy.

## Notes

The trend chart shows daily request volume. The latency chart compares each service's average daily p95 over the selected period. The search degradation callout is grounded in the supplied observations: search p95 increases from 335 ms on Oct 21 to 1,389 ms on Oct 30.

# dashboard
