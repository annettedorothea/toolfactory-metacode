# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

Language / architecture cheat sheet: [`cheatsheet.md`](cheatsheet.md) (also **Metacode: Open Cheatsheet**).

| Package                | Role                                                  |
| ---------------------- | ----------------------------------------------------- |
| `todo-api/app`         | Hono + SQLite HTTP API (`.mcode`)                     |
| `todo-api/mcp`         | Product MCP + specs (`specs/` → `todomcp`)            |
| `todo-api/mcp-dev`     | API Dev MCP + example specs (`todomcp-dev`)           |
| `todo-api/mcp-queries` | Generated product MCP for queries (`todomcp-queries`) |
| `todo-api/mcp-sim`     | API Sim MCP + example specs (`todomcp-sim`)           |
| `todo-web/vue`         | Vue client (Pinia store)                              |
| `todo-web/vanilla`     | Vanilla client (mini-store + HTML template literals)  |
| `todo-web/mcp-dev`     | Web Dev MCP + example specs (Vue/Vanilla `:dev`)      |
| `todo-web/mcp-sim`     | Web Sim MCP + example specs (Vue/Vanilla `:sim`)      |
| `todo-e2e`             | Shared Playwright DOM contract (Vue + Vanilla)        |
| `orders-stream`        | JSONL orders → mcode outcomes/projection → CSV        |

## URLs / ports

Getrennte Ports, damit Product/Dev/Sim und Vue/Vanilla parallel laufen können.
Override mit `PORT=…` wenn nötig.

| Script                | URL                       | Server            | MCP server            |
| --------------------- | ------------------------- | ----------------- | --------------------- |
| `npm run api`         | http://127.0.0.1:3000/api |                   | `todomcp`             |
| `npm run api:dev`     | http://127.0.0.1:3001/api |                   | `todomcp-dev`         |
| `npm run api:sim`     | http://127.0.0.1:3002/api |                   | `todomcp-sim`         |
| `npm run vue`         | http://127.0.0.1:5173     | `api` `:3000`     | —                     |
| `npm run vue:dev`     | http://127.0.0.1:5174     | `api:dev` `:3001` | `todomcp-vue-dev`     |
| `npm run vue:sim`     | http://127.0.0.1:5175     |                   | `todomcp-vue-sim`     |
| `npm run vanilla`     | http://127.0.0.1:5183     | `api` `:3000`     | —                     |
| `npm run vanilla:dev` | http://127.0.0.1:5184     | `api:dev` `:3001` | `todomcp-vanilla-dev` |
| `npm run vanilla:sim` | http://127.0.0.1:5185     |                   | `todomcp-vanilla-sim` |

API health: `GET http://127.0.0.1:3000/api` (3001/3002 analog) →
`ok`, `simulation`, `devExecute`, `db`/`dbPath`, plus `modes.*.meaning` und MCP-Namen
(`todomcp` / `todomcp-dev` / `todomcp-sim`).

Specs liegen beim jeweiligen MCP-Paket (`todo-api/mcp/specs/`, `mcp-dev/specs/`,
`mcp-sim/specs/`, `todo-web/mcp-*/specs/`). Skill `run-specs` (Release-Gate): Voraussetzung `npm run start:all`, davor
Clean-Check der Product-DB; dann Product-API `todomcp` vollautomatisch + Web
Dev/Sim **halbautomatisch** (Browser → MCP → Sichtprüfung) für Vue **und**
Vanilla.

Assignee: optionales Freitext-Feld am Todo + `datalist` aus
`GET /api/users/names` (hartcoded User-Gateway `listUserNames`). Keine
Validierung — Tipp oder Listenwahl. API-Sim zeigt den Stub an `sim_todo_getUserNames`.

### API vs FE

- **Product-API** (`api`, `:3000`): öffentliches `/api` für Normal-FE, Sim-FE und
  `todomcp`.
- **API Dev** (`api:dev`, `:3001`): `/dev/execute` für `todomcp-dev` **und**
  dieselbe Memory-DB für FE-Dev (`vue:dev` / `vanilla:dev`).
- **API Sim** (`api:sim`, `:3002`): `/dev/execute` für `todomcp-sim`.
- Das Frontend spricht API-`/dev/execute` nicht an; FE-Dev proxy’t nur `/api`
  auf `:3001`. Override: `TODO_API_URL=…`.

### FE: normal vs Dev vs Sim

- **Normal** (`vue` / `vanilla`): UI → Product `:3000`, kein Web-MCP.
- **Dev** (`vue:dev` / `vanilla:dev`): WS-Bridge → Web-Dev-MCP; `/api` →
  `api:dev` `:3001` (geteilt mit `todomcp-dev`). Tab offen halten.
- **Sim** (`vue:sim` / `vanilla:sim`): Simulation → Web-Sim-MCP; Gateways nur
  per Stub (kein API-Server nötig).

FE-Module: `commons` / `categories` / `todos` (cross-module `call`). API: `todo` +
`logging` (cross-module `spawn`). Dev/Sim tool names: `{dev|sim}_{module}_{op}`
(z. B. `dev_todos_newTodoChanged`, `dev_todo_createTodo`). Product-MCP unverändert.

```sh
npm run setup           # install + build (+ Playwright Chromium via todo-e2e)
npm run start:all       # all APIs + Vue/Vanilla (normal/dev/sim); Ctrl+C stops
npm run kill:all        # free demo ports if something was left running
npm test                # API + e2e (Vue + Vanilla) + orders-stream + MCP smoke
npm run test:e2e        # shared DOM e2e for Vue and Vanilla (beide nacheinander)
npm run test:e2e:vue    # Vue only
npm run test:e2e:vanilla
npm run smoke:mcp       # one MCP call per server (product/dev/sim + web)
npm run api             # Product API :memory: :3000
npm run api:dev         # API Dev-Execute :3001
npm run api:sim         # API Sim :3002
npm run vue             # Vue normal :5173 → Product :3000
npm run vue:dev         # Vue + FE Dev-Execute :5174 → api:dev :3001
npm run vue:sim         # Vue Sim :5175 (stubs, no API)
npm run vanilla         # Vanilla normal :5183 → Product :3000
npm run vanilla:dev     # Vanilla + FE Dev-Execute :5184 → api:dev :3001
npm run vanilla:sim     # Vanilla Sim :5185 (stubs, no API)
```

`start:all` eignet sich für einen manuellen Sweep vor dem Release (URLs + MCP-Zuordnung
werden ausgegeben). Läuft im Watch-Mode: ein gemeinsames `tsc --watch` für die API,
`node --watch` pro API-Prozess, Vite-HMR für alle FEs — ohne Prozess-Neustart bei
Code-Änderungen. Product/Dev/Sim nutzen frische File-DBs unter `todo-api/app/data/`
(bei Start gelöscht) und starten **sqlite3-admin** für jede DB
(`:3891` / `:3892` / `:3893`) — darin auch Tabelle `journal` (Call-Bags / Stages).
Einzel-Scripts `api` / `api:dev` / `api:sim` bleiben `:memory:` (ohne Admin) und nutzen
`dev-server.mjs` (tsc + node watch). Web-Dev/Sim: Tab auf der jeweiligen FE-URL öffnen.
`SKIP_BUILD=1` überspringt den initialen API-`tsc`. `kill:all` räumt Demo- + Admin-Ports ab.

Leaf packages still have `generate` (`metacode generate .`) for the published
CLI. Monorepo release / generator changes: from repo root use `npm run generate`
(local `language/bin`) and `npm run qa` (orchestrates examples format/lint/tc/test).

Open this folder as the workspace so `.cursor/mcp.json` resolves
`node_modules/@toolfactory.dev/mcp-runtime/…/main.js` + MCP `src/…/module.json`
(same layout as toolfactory-mcp demos: `examples/` is self-contained, not a root
workspace — `npm install` here installs the host into this folder’s `node_modules`).
After `setup`, start the matching process for each MCP (also start `npm run api`
for any UI that needs `/api`).

While changing the Metacode language in the monorepo, use root `npm run preview:extension`
(builds generator + regenerates demos) and uninstall an older Metacode VSIX if it fights Preview.

Root `npm run qa` covers language + extension + examples (after local regenerate),
including Playwright e2e for **Vue and Vanilla** and `smoke:mcp` for all seven
example MCP servers. Full product specs under `todo-api/mcp/specs/` stay an agent
skill (`run-specs`) against `todomcp` + a clean API DB (`start:all` resets file DBs) — not against Vue/Vanilla.
