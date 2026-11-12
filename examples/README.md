# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

Language / architecture cheat sheet: [`cheatsheet.md`](cheatsheet.md) (also **Metacode: Open Cheatsheet**).

| Package            | Role                                                        |
| ------------------ | ----------------------------------------------------------- |
| `todo-api`         | Hono + SQLite HTTP API (`.mcode`)                           |
| `todo-vue`         | Vue client (Pinia store)                                    |
| `todo-vanilla`     | Vanilla client (mini-store + HTML template literals)        |
| `todo-e2e`         | Shared Playwright DOM contract (Vue + Vanilla)              |
| `todo-mcp`         | Product MCP (OpenAPI / `.mcp` catalog)                      |
| `todo-dev-mcp`     | API Dev MCP (`dev_*` → `:3000/dev/execute`)                 |
| `todo-sim-mcp`     | API Sim MCP (`sim_*` → `:3000/dev/execute` + gateway stubs) |
| `todo-vue-dev-mcp` | Vue Dev MCP (`dev_*` → `:5173/dev/execute`, Live-Tab)       |
| `todo-vue-sim-mcp` | Vue Sim MCP (`sim_*` → `:5173/dev/execute` + gateway stubs) |
| `orders-stream`    | JSONL orders → mcode outcomes/projection → CSV              |

```sh
npm run setup   # install + build (+ Playwright Chromium via todo-e2e)
npm start       # kill :3000/:5173, then API (:memory:) + Vue
npm run demo:kill-all
npm test        # API tests + shared e2e (Vue + Vanilla) + orders-stream
npm run qa      # tc + test + MCP verify (run from this folder)
npm run dev:todo-vanilla   # vanilla UI on :5175 (API separately)
```


Open this folder as the workspace so `.cursor/mcp.json` resolves
`node_modules/@toolfactory.dev/mcp-runtime/…/main.js` + `todo-mcp` / `todo-dev-mcp` `out/…/module.json`
(same layout as toolfactory-mcp demos: `examples/` is self-contained, not a root
workspace — `npm install` here installs the host into this folder’s `node_modules`).
After `setup`, start the API (`npm start` or `todo-api` alone) before using MCP tools.
For Dev MCP (`todomcp-dev`) use `npm run dev:todo-api` so `/dev/execute` is on.
For Sim MCP (`todomcp-sim`) use `npm run dev:todo-api:sim` (`TODO_DEV_EXECUTE=1` + `METACODE_SIMULATION=1`).
For Vue Dev MCP (`todomcp-vue-dev`) use `npm run dev:todo-vue` and keep a browser tab on `:5173`.
For Vue Sim MCP (`todomcp-vue-sim`) use `npm run dev:todo-vue:sim` (same + `METACODE_SIMULATION=1`) with a tab open.

While changing the Metacode language in the monorepo, use root `npm run preview:extension`
(builds generator + regenerates demos) and uninstall an older Metacode VSIX if it fights Preview.

Lint/Prettier live at the **metacode repo root** (`npm run lint` / `format:check`). From the monorepo root, `npm run qa` covers language + examples tests/e2e; `npm run qa:examples` adds MCP `verify`.
