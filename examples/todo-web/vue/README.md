# Todo Web (Vue)

Vue + Vite + Pinia client for the Metacode Todo demo. Handwritten UI; flows from `.mcode`.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # all APIs + Vue/Vanilla modes
# or only Vue:
npm run vue                # http://127.0.0.1:5173 → Product :3000
npm run vue:dev            # :5174 + Web Dev MCP → api:dev :3001
npm run vue:sim            # :5175 + Web Sim MCP (gateway stubs, no API)
```

`vue:dev` needs `npm run api:dev`. Ports and MCP mapping: [`examples/README.md`](../../README.md).
