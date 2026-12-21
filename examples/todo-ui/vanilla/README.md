# Todo Web (Vanilla)

Vanilla + Vite client for the Metacode Todo demo. Handwritten UI; flows from `.mcode`. The UI renders query DTOs and fires commands; lookups read the store.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # API :3000 + Vanilla
# or only Vanilla:
npm run vanilla            # http://127.0.0.1:5183 → API :3000
```

Needs `npm run api` (or `start:all`). Ports and MCP mapping: [`examples/README.md`](../../README.md).
