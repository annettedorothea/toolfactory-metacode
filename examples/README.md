# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

| Package        | Role                                                     |
| -------------- | -------------------------------------------------------- |
| `todo-api`     | Hono + SQLite HTTP API (`.mcode`)                        |
| `todo-vue`     | Vue client + Playwright e2e                              |
| `todo-mcp`     | Product MCP (OpenAPI / `.mcp` catalog)                   |
| `todo-dev-mcp` | Dev MCP (`dev_*` tools → `/dev/execute`)                 |
| `todo-sim-mcp` | Sim MCP (`sim_*` tools → `/dev/execute` + gateway stubs) |

```sh
npm run setup   # install + build (+ Playwright Chromium)
npm start       # kill :3000/:5173, then API (:memory:) + Vue
npm run demo:kill-all
npm test        # API tests + Vue e2e
npm run qa      # tc + test + MCP verify (run from this folder)
```

Open this folder as the workspace so `.cursor/mcp.json` resolves
`node_modules/@toolfactory.dev/mcp-runtime/…/main.js` + `todo-mcp` / `todo-dev-mcp` `out/…/module.json`
(same layout as toolfactory-mcp demos: `examples/` is self-contained, not a root
workspace — `npm install` here installs the host into this folder’s `node_modules`).
After `setup`, start the API (`npm start` or `todo-api` alone) before using MCP tools.
For Dev MCP (`todomcp-dev`) use `npm run dev:todo-api` so `/dev/execute` is on.
For Sim MCP (`todomcp-sim`) use `npm run dev:todo-api:sim` (`TODO_DEV_EXECUTE=1` + `METACODE_SIMULATION=1`).

While changing the Metacode language in the monorepo, use root `npm run preview:extension`
(builds generator + regenerates demos) and uninstall an older Metacode VSIX if it fights Preview.

Lint/Prettier live at the **metacode repo root** (`npm run lint` / `format:check`). From the monorepo root, `npm run qa` covers language + examples tests/e2e; `npm run qa:examples` adds MCP `verify`.
