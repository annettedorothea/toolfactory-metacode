# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

| Package    | Role                              |
| ---------- | --------------------------------- |
| `todo-api` | Hono + SQLite HTTP API (`.mcode`) |
| `todo-vue` | Vue client + Playwright e2e       |
| `todo-mcp` | MCP server talking to the API     |

```sh
npm run setup   # install + build (+ Playwright Chromium)
npm start       # kill :3000/:5173, then API (:memory:) + Vue
npm run demo:kill-all
npm test        # API tests + Vue e2e
npm run qa      # tc + test + MCP verify (run from this folder)
```

Open this folder as the workspace so `.cursor/mcp.json` resolves `todo-mcp/out/...`. After `setup`, start the API (`npm start` or `todo-api` alone) before using MCP tools.

Lint/Prettier live at the **metacode repo root** (`npm run lint` / `format:check`). From the monorepo root, `npm run qa` covers language + examples tests/e2e; `npm run qa:examples` adds MCP `verify`.
