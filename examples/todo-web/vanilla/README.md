# Todo Web (Vanilla)

Vanilla + Vite client for the Metacode Todo demo. Mini-store + HTML template literals; flows from `.mcode`.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # all APIs + Vue/Vanilla modes
# or only Vanilla:
npm run vanilla            # http://127.0.0.1:5183 → Product :3000
npm run vanilla:dev        # :5184 + Web Dev MCP → api:dev :3001
npm run vanilla:sim        # :5185 + Web Sim MCP (gateway stubs, no API)
```

`vanilla:dev` needs `npm run api:dev`. Ports and MCP mapping: [`examples/README.md`](../../README.md).
