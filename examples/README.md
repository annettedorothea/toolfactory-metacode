# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

Language / architecture cheat sheet: [`cheatsheet.md`](cheatsheet.md) (also **Metacode: Open Cheatsheet**).

| Package            | Role                                                 |
| ------------------ | ---------------------------------------------------- |
| `todo-api/app`     | Hono + SQLite HTTP API (`.mcode`)                    |
| `todo-api/mcp`     | Product MCP + specs (`specs/` → `todomcp`)           |
| `todo-api/mcp-dev` | API Dev MCP + example specs (`todomcp-dev`)          |
| `todo-web/vue`     | Vue client (Pinia store)                             |
| `todo-web/vanilla` | Vanilla client (mini-store + HTML template literals) |
| `todo-web/specs/`  | Half-automated UI specs (Dev seed + Sichtprüfung)    |
| `todo-e2e`         | Shared Playwright DOM contract (Vue + Vanilla)       |
| `orders-stream`    | JSONL orders → mcode outcomes/projection → CSV       |

## URLs / ports

Eine API-Welt: Product `/api` und Dev `/dev/execute` teilen Port und DB.
Override mit `PORT=…` wenn nötig.

| Script            | URL                       | Server        | MCP server              |
| ----------------- | ------------------------- | ------------- | ----------------------- |
| `npm run api`     | http://127.0.0.1:3000/api |               | `todomcp`, `todomcp-dev` |
| `npm run api:dev` | same as `api`             | alias         | `todomcp-dev`            |
| `npm run vue`     | http://127.0.0.1:5173     | `api` `:3000` | —                        |
| `npm run vanilla` | http://127.0.0.1:5183     | `api` `:3000` | —                        |

API health: `GET http://127.0.0.1:3000/api` → `ok`, `devExecute`, `db`/`dbPath`,
plus `modes.devExecute.meaning` und MCP-Namen (`todomcp` / `todomcp-dev`).

Specs: `todo-api/mcp/specs/` (Product), `todo-api/mcp-dev/specs/` (Dev: Pins,
optionale Gateway-Stubs), `todo-web/specs/` (UI half-automated). Skill
`run-specs` (Release-Gate): Voraussetzung `npm run start:all`, Clean-Check der
einen DB; dann Product → API-Dev → UI-Sicht (Vue und Vanilla).

Assignee: optionales Freitext-Feld am Todo + `datalist` aus
`GET /api/users/names` (hartcoded User-Gateway `listUserNames`). Keine
Validierung — Tipp oder Listenwahl. Optionaler Stub: `dev_todo_getUserNames`
mit Body-Feld `names`.

### Product vs Dev

- **Product** (`/api`, `todomcp`): öffentliches API für FE und Product-Specs;
  keine Pins/Stubs.
- **Dev** (`/dev/execute`, `todomcp-dev`): Pins, Journal-`id`/`timestamp`,
  **optionale** Gateway-Stubs im Body; gleiche DB wie Product.
- FE spricht nur Product `/api` an (kein FE-MCP, keine Vite-`/dev/execute`-Bridge).

FE-Module: `commons` / `categories` / `todos` (cross-module `call`). API: `todo` +
`logging` (cross-module `spawn`). Dev tool names: `dev_{module}_{op}` (z. B.
`dev_todo_createTodo`). Product-MCP unverändert.

```sh
npm run setup           # install + build (+ Playwright Chromium via todo-e2e)
npm run start:all       # API :3000 + Vue + Vanilla; Ctrl+C stops
npm run kill:all        # free demo ports if something was left running
npm test                # API + e2e (Vue + Vanilla) + orders-stream + MCP smoke
npm run test:e2e        # shared DOM e2e for Vue and Vanilla (beide nacheinander)
npm run test:e2e:vue    # Vue only
npm run test:e2e:vanilla
npm run smoke:mcp       # one MCP call per server (todomcp + todomcp-dev)
npm run api             # API :memory: :3000 with /dev/execute
npm run vue             # Vue :5173 → API :3000
npm run vanilla         # Vanilla :5183 → API :3000
```

`start:all` eignet sich für einen manuellen Sweep vor dem Release (URLs + MCP-Zuordnung
werden ausgegeben). Läuft im Watch-Mode: ein gemeinsames `tsc --watch` für die API,
`node --watch` für die API, Vite-HMR für die FEs. Eine frische File-DB unter
`todo-api/app/data/todo.sqlite` (bei Start gelöscht; Tabelle `journal` für
Call-Bags / Stages). Einzel-Script `api` bleibt `:memory:` und nutzt
`dev-server.mjs`. `SKIP_BUILD=1` überspringt den initialen API-`tsc`.
`kill:all` räumt Demo-Ports ab.

Leaf packages still have `generate` (`metacode generate .`) for the published
CLI. Monorepo release / generator changes: from repo root use `npm run generate`
(local `language/bin`) and `npm run qa` (orchestrates examples format/lint/tc/test).

Open this folder as the workspace so `.cursor/mcp.json` resolves
`node_modules/@toolfactory.dev/mcp-runtime/…/main.js` + MCP `src/…/module.json`
(same layout as toolfactory-mcp demos: `examples/` is self-contained, not a root
workspace — `npm install` here installs the host into this folder’s `node_modules`).
After `setup`, start `npm run api` (or `start:all`) for MCP and UI.

While changing the Metacode language in the monorepo, use root `npm run preview:extension`
(builds generator + regenerates demos). Preview disables only the installed
`toolfactory.metacode-extension` VSIX so it does not fight Dev Host; other
extensions (e.g. MCP) stay enabled.

Root `npm run qa` covers language + extension + examples (after local regenerate),
including Playwright e2e for **Vue and Vanilla** and `smoke:mcp` for the two
example MCP servers. Full specs stay an agent skill (`run-specs`) against
`todomcp` / `todomcp-dev` + a clean API DB (`start:all` resets the file DB).
