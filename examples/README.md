# Metacode Todo demos

Mini-monorepo shipped with the Metacode VSIX (`createDemoWorkspace`).

Language / architecture cheat sheet: [`cheatsheet.md`](cheatsheet.md) (also **Metacode: Open Cheatsheet**).

| Package            | Role                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `todo-api/app`     | `node:http` + SQLite HTTP API (`.mcode`)                                                  |
| `todo-api/mcp`     | Product MCP + specs (`specs/public` → `todo-api`, `alice`/`admin` → `todo-api-oauth`)     |
| `todo-api/mcp-dev` | API Dev MCP + example specs (`todo-api-dev`)                                              |
| `todo-ui/vanilla`  | Vanilla client (queries for views, commands for events; `.ui` preview at `/preview.html`) |
| `todo-ui/mcp`      | UI MCP (`todo-ui.mcp`) + Playwright against Vanilla on `:5183`                            |
| `todo-ui/specs/`   | UI NL specs (`public/` → `todo-ui`; `alice`/`admin` → `loginAs` then `todo-ui`)           |
| `orders-stream`    | JSONL orders → mcode outcomes/projection → CSV                                            |

## URLs / ports

Eine API-Welt: Product `/api` und Dev `/dev/execute` teilen Port und DB.
Override mit `PORT=…` wenn nötig.

| Script            | URL                                | Server        | MCP server                 |
| ----------------- | ---------------------------------- | ------------- | -------------------------- |
| `npm run idp`     | http://127.0.0.1:3060              |               | —                          |
| `npm run api`     | http://127.0.0.1:3000/api          |               | `todo-api`, `todo-api-dev` |
| start:all MCP     | http://127.0.0.1:3070/mcp          | `api` `:3000` | `todo-api-oauth`           |
| `npm run api:dev` | same as `api`                      | alias         | `todo-api-dev`             |
| `npm run vanilla` | http://127.0.0.1:5183              | `api` `:3000` | `todo-ui`                  |
| preview           | http://127.0.0.1:5183/preview.html | `api` `:3000` | —                          |

API health: `GET http://127.0.0.1:3000/api` → `ok`, `devExecute`, `db`/`dbPath`,
plus `modes.devExecute.meaning` und MCP-Namen (`todo-api` / `todo-api-dev`).

Specs: `todo-api/mcp/specs/public|alice|admin/` (Product), `todo-api/mcp-dev/specs/`
(Dev: Pins, optionale Gateway-Stubs), `todo-ui/specs/public|alice|admin/` (UI).
Skill `run-specs`: Voraussetzung `npm run start:all`; jede API-Spec beginnt mit
`dev_todo_reset` + GIVEN-Seed über `todo-api-dev`; dann public (`todo-api`, kein
Login) → alice Login → admin Login (`todo-api-oauth`) → API-Dev. UI-Specs:
Reset + Seed → `reloadApp` auf `todo-ui`; public ohne Login, alice/admin mit
`loginAs`.

Assignee: IdP-Namen `alice`, `bob`, `admin` aus `GET /api/users/names`.
Writes brauchen ein Portal-JWT (`node todo-api/get-token.mjs alice`). User
legen Todos nur für sich an; Admin wählt den Assignee. Optionaler Stub:
`dev_todo_getUserNames` mit Body-Feld `names`. Dev-Writes: Body-`credential`
`todo-dev` (Adapter mintet Admin-JWT).

### Product vs Dev

- **Product** (`/api`, `todo-api`): öffentliches API für FE und Product-Specs;
  keine Pins/Stubs.
- **Dev** (`/dev/execute`, `todo-api-dev`): Pins, Journal-`id`/`timestamp`,
  **optionale** Gateway-Stubs im Body, `dev_todo_reset` (Clean-State);
  gleiche DB wie Product.
- FE spricht nur Product `/api` an. UI-MCP (`todo-ui`) fährt die Vanilla-Seite per Playwright.
- `.api` erzeugt den HTTP-Router. OpenAPI, HTTP-Client und Dev-MCP-Catalog nur aus einer lokalen `todo-api/app/metacode.config.json` (gitignored). Vorlage: `metacode.config.example.json` kopieren und Pfade anpassen; generate liest die Example-Datei nicht. Fehlende Datei oder Schlüssel → nichts. Parent-Ordner muss existieren; fehlende Sibling-Module legt generate nicht an. `client` nur in ein Browser-Projekt (tsconfig `lib` mit `DOM`; Demo: `todo-ui/vanilla/src/http/`). Client-Methoden heißen `{module}{Op}`. Vanilla-Adapter mappt sie auf die UI-`gateways`.
- `.ui` mappt Controls auf FE-Commands. Mehrere `.ui`-Dateien im Projektordner sind Kataloge; Control-Namen müssen dateiübergreifend eindeutig sein. Generate schreibt Binder, View, Preview und Queries nach `src/ui/generated/` (oder nach `uiBind` / `uiPreview` in lokaler `todo-ui/vanilla/metacode.config.json`). Jede `.ui`-Datei deklariert Reads in `state { }`. Im Vite-Dev hängt die App `window.metacodeUiQueries` an. Basic-Widgets und je Control eine Datei unter `src/ui/controls/` entstehen einmal und bleiben handeditierbar. Parent-Ordner muss existieren. Die App setzt diese Controls ins handgeschriebene Layout; Preview rendert den gewählten Katalog und importiert dieselben Control-Dateien. Simulator: `http://127.0.0.1:5183/preview.html` (Tabs, links der Katalog, rechts Query-DTOs und Command-Journal; Klick auf eine Journal-Zeile zeigt die Bag). Route-Klicks ändern `routeView`, die Preview-URL bleibt.
- UI-Katalog-JSON nur wenn lokale `todo-ui/vanilla/metacode.config.json` den Key `uiCatalog` setzt. Vorlage: `metacode.config.example.json` kopieren; generate liest die Example-Datei nicht. Fehlende Datei oder Schlüssel → nichts. Parent-Ordner muss existieren. Demo-Pfad: `../mcp/ui/todo.ui-catalog.json` (committed). `todo-ui/mcp/todo-ui.mcp` kuratiert die UI-Tools; Catalog und Hooks sind committed, damit `tsc` ohne MCP-CLI läuft.

FE-Module: `commons` / `categories` / `todos` (cross-module `call`). API: `todo` +
`logging` (cross-module `spawn`). Dev tool names: `dev_{module}_{op}` (z. B.
`dev_todo_createTodo`). Product-MCP unverändert.

```sh
npm run setup           # install + build
npm run start:all       # IdP :3060 + API :3000 + todo-api-oauth :3070 + Vanilla; Ctrl+C stops
npm run kill:all        # free demo ports if something was left running
npm test                # API + orders-stream + MCP smoke
npm run smoke:mcp       # one MCP call per stdio server (todo-api + todo-api-dev)
npm run api             # API :memory: :3000 with /dev/execute
npm run vanilla         # Vanilla :5183 → API :3000
```

`start:all` eignet sich für einen manuellen Sweep vor dem Release (URLs + MCP-Zuordnung
werden ausgegeben). Läuft im Watch-Mode: ein gemeinsames `tsc --watch` für die API,
`node --watch` für die API, Vite-HMR für die FE. Eine frische File-DB unter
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
including `smoke:mcp` for the two example MCP servers. Full specs stay an
agent skill (`run-specs`) against
`todo-api` / `todo-api-oauth` / `todo-api-dev` / `todo-ui`. Each API spec resets via
`dev_todo_reset` (`start:all` still deletes the file DB on process start). UI specs
reload the page after that reset.
