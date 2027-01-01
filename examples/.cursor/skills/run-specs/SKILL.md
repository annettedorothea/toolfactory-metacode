---
name: run-specs
description: >-
    Runs example MCP specs: public todo-api API specs, then alice and admin
    login blocks on todo-api-oauth, then todo-api-dev API Dev specs, then UI
    specs on todo-ui (public, then loginAs alice and admin). Reports a compact
    chat audit. Use when the user asks to run/execute/check specs, says
    "führe die specs aus", or release step 3.
---

# Specs ausführen

Blöcke in dieser Reihenfolge:

1. **API Product public** — `todo-api` stdio, kein Login
2. **API Product alice** — Login als alice, dann `todo-api-oauth`
3. **API Product admin** — Login als admin, dann `todo-api-oauth`
4. **API Dev** — `todo-api-dev` (Pins, optionale Stubs)
5. **UI public** — `todo-ui` stdio, kein `loginAs`
6. **UI alice** — `loginAs` alice, dann `todo-ui`
7. **UI admin** — `loginAs` admin, dann `todo-ui`

**Nicht** curl/fetch/HTTP-Fallback. Fehlt MCP/API/IdP/OAuth-Host/UI → User
bitten zu starten (siehe Rule `specs-via-mcp`), nicht selbst umbiegen.

## Voraussetzung

User startet den Demo-Stack (Repo-Root oder `examples/`):

```sh
npm run start:all
```

Das bringt IdP (`:3060`), API (`:3000`, Product + Dev), todo-api-oauth-Host
(`:3070`) und Vanilla Product-UI (`:5183`).

MCP-Server `todo-api`, `todo-api-oauth`, `todo-api-dev` und `todo-ui` aktiv.
`todo-api` ist stdio ohne Login (nur public Tools). `todo-api-oauth` braucht
Cursor-OAuth gegen den IdP. `todo-ui` hält eine Playwright-Session gegen die
Todo UI.

### Reset + GIVEN **zu Beginn jeder API-Spec**

Jede API-Spec startet unabhängig. Erster Schritt immer über `todo-api-dev`:

1. `dev_todo_reset` mit Journal-`id` (z. B. `{ "id": "spec-public-01-reset" }`).
2. Restliches GIVEN der Spec-Datei (Seed über Dev-Tools, gepinnte `id`s).
   Writes: `"credential": "todo-dev"` (Dev-Adapter mintet Admin-JWT). Admin-`createTodo` braucht `"assignee"` aus der IdP-Liste.

Reset-Antwort muss `ok: true`, nur `defaultCategory`, `todoList: []` zeigen.
Kein Clean-Check, kein Restart, keine Aufräum-Deletes. Fehlt `dev_todo_reset`
→ MCP/API neu laden bzw. User bitten; nicht per HTTP umgehen.

### Reset + GIVEN **zu Beginn jeder UI-Spec**

Jede UI-Spec startet unabhängig. GIVEN: `dev_todo_reset` (und Seed) über
`todo-api-dev`, dann `reloadApp` auf `todo-ui`. Login-Blöcke: danach `loginAs`
mit `alice` oder `admin`. Kategorie wählen mit `selectCategory` (public/alice)
bzw. `selectCategoryAdmin` (admin). GIVEN nicht gegen die Schritt-Erwartung
werten. `todo-ui` fehlt → **Hinweis**.

## Block A — API Product public

Specs: `todo-api/mcp/specs/public/*.md` (numerisch).

GIVEN: `todo-api-dev`. WHEN/THEN: `todo-api` (kein Login, keine Identitätsprobe).

1. Reset + GIVEN (oben).
2. Namespace per `GetDynamicTools` finden, Schema lesen, `CallDynamicTool`.
3. Argumente flach laut Schema.
4. Pro Spec: GIVEN → Schritte → Erwartung gegen Tool-Ergebnis → Audit-Zeilen.

Write-Tools sind ohne Login nicht ausführbar. Die Deny-Spec wertet das als Pass,
solange Seed-Daten unverändert bleiben.

## Login / Identität (alice, admin)

Cursor-OAuth an `todo-api-oauth` gilt für die ganze Session. Specs **nicht**
gegen die zufällige aktuelle Session fahren.

Ablauf pro Block:

1. Agent **weist den User an**, sich im IdP/Cursor-OAuth als **`alice`** bzw.
   **`admin`** einzuloggen (Demo-Users am IdP) und MCP ggf. zu refreshen.
   Dann auf Bestätigung warten.
2. Identity-Probe über die erste Spec des Blocks (`alice/01` bzw. `admin/01`),
   inklusive Reset + GIVEN. alice: angelegtes Todo hat assignee `alice`.
   admin: `createCategory` gelingt.
3. Probe ok → restliche Specs dieses Blocks (numerisch). Pro Spec zuerst GIVEN.
4. **Falsche Rolle nach Anweisung** → Specs dieses Blocks **Fail**.
5. User **lehnt Login ab / bricht ab** → Specs dieses Blocks **Hinweis** (Skip).

Bei oauth `needsAuth` → `mcp_auth`, dann User-Login.

Reihenfolge: public, dann alice-Block, dann admin-Block.

## Block B — API Product alice

Specs: `todo-api/mcp/specs/alice/*.md` (numerisch).

GIVEN: `todo-api-dev`. WHEN/THEN: `todo-api-oauth`.

## Block C — API Product admin

Specs: `todo-api/mcp/specs/admin/*.md` (numerisch).

GIVEN: `todo-api-dev`. WHEN/THEN: `todo-api-oauth`.

## Block D — API Dev

Specs: `todo-api/mcp-dev/specs/*.md` (numerisch).

MCP: `todo-api-dev` (Base URL `http://localhost:3000` → `/dev/execute/…`).

1. Reset + GIVEN der Spec (oben).
2. Tools `dev_todo_*`; optionale Gateway-Stubs sind Catalog-Properties, nicht required.
3. Pro Spec: GIVEN → Schritte → Erwartung → Audit.

## Todo UI: Login über loginAs

UI-Specs brauchen kein Cursor-OAuth. Login ist das Tool `loginAs` in GIVEN.

1. **Public:** `todo-ui/specs/public/*.md` — nach Reset + `reloadApp`, kein `loginAs`.
2. **Alice:** `todo-ui/specs/alice/*.md` — GIVEN endet mit `loginAs` `{ "user": "alice" }`.
3. **Admin:** `todo-ui/specs/admin/*.md` — GIVEN endet mit `loginAs` `{ "user": "admin" }`.

## Bewertung

- **Pass**: Erwartung erfüllt (API: Tool-Body).
- **Fail**: Erwartung verfehlt; oder Rolle nach Login-Anweisung falsch.
- **Hinweis**: MCP-Namespace oder Host nicht erreichbar; `dev_todo_reset` fehlt;
  User hat Login abgebrochen.

## Audit

Kompakt im Chat. Pro Spec Call-Zeilen + ✅/❌, dann Gesamturteil.
Siehe Rule `specs-via-mcp`.

Am Ende ein Blick-Urteil über den ganzen Lauf:

```markdown
# Specs-Audit <timestamp>

**Alles grün** — N Specs

Session: todo-api … · todo-api-oauth alice … · admin … · todo-api-dev … · todo-ui … · start:all …

|     | Spec / Client                                |
| --- | -------------------------------------------- |
| ✅  | todo-api/mcp/specs/public/01-list-categories |
| ✅  | todo-api/mcp/specs/alice/01-create-own-todo  |
| ✅  | todo-api/mcp/specs/admin/01-create-category  |
| ✅  | todo-api/mcp-dev/specs/03-dev-get-user-names |
| ✅  | todo-ui/specs/public/01-shell                |
```
