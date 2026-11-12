# Orders stream (mcode)

JSONL orders → per-line `processOrderLine` (outcomes) → in-memory projection → **CSV**.

| Layer          | Owns                                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| `orders.mcode` | Outcomes (`purchase` / `refund` / `cancel` / `invalid`), projection effects, `getProjection`, alert spawn |
| Adapters       | JSONL streaming, parse, transform loop, CSV write                                                         |

```sh
npm run generate   # or Metacode extension validate-on-save
npm start          # → out/projection.csv
npm test
```

CLI:

```sh
node out/adapters/cli/start.js data/sample.orders.jsonl out/projection.csv
```

Open `out/projection.csv` to inspect category totals.
