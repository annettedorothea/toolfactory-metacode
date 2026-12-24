---
name: run-specs
description: >-
    Runs example MCP specs: public todomcp API specs, then alice and admin
    login blocks on todomcp-oauth, then todomcp-dev API Dev specs. UI specs
    stay later. Reports a compact chat audit. Use when the user asks to
    run/execute/check specs, says "führe die specs aus", or release step 3.
---

# Specs ausführen

Blöcke in dieser Reihenfolge:

1. **API Product public** — `todomcp` stdio, kein Login
2. **API Product alice** — Login als alice, dann `todomcp-oauth`
3. **API Product admin** — Login als admin, dann `todomcp-oauth`
4. **API Dev** — `todomcp-dev` (Pins, optionale Stubs)

UI-Specs (`todo-ui/specs/`) in diesem Stand nicht fahren.

**Nicht** curl/fetch/HTTP-Fallback. **Nicht** Headless-Browser für Specs
(`smoke:mcp` bleibt der Stdio-Smoke). Fehlt MCP/API/IdP/OAuth-Host → User
bitten zu starten (siehe Rule `specs-via-mcp`), nicht selbst umbiegen.

## Voraussetzung

User startet den Demo-Stack (Repo-Root oder `examples/`):

```sh
npm run start:all
```

Das bringt IdP (`:3060`), API (`:3000`, Product + Dev), todomcp-OAuth-Host
(`:3070`) und Vanilla Product-UI.

MCP-Server `todomcp`, `todomcp-oauth` und `todomcp-dev` aktiv.
`todomcp` ist stdio ohne Login (nur public Tools). `todomcp-oauth` braucht
Cursor-OAuth gegen den IdP.

### Reset + GIVEN **zu Beginn jeder Spec**

Jede Spec startet unabhängig. Erster Schritt immer über `todomcp-dev`:

1. `dev_todo_reset` mit Journal-`id` (z. B. `{ "id": "spec-public-01-reset" }`).
2. Restliches GIVEN der Spec-Datei (Seed über Dev-Tools, gepinnte `id`s).
   Writes: `"credential": "todo-dev"` (Dev-Adapter mintet Admin-JWT). Admin-`createTodo` braucht `"assignee"` aus der IdP-Liste.

Reset-Antwort muss `ok: true`, nur `defaultCategory`, `todoList: []` zeigen.
Kein Clean-Check, kein Restart, keine Aufräum-Deletes. Fehlt `dev_todo_reset`
→ MCP/API neu laden bzw. User bitten; nicht per HTTP umgehen.

## Block A — API Product public

Specs: `todo-api/mcp/specs/public/*.md` (numerisch).

GIVEN: `todomcp-dev`. WHEN/THEN: `todomcp` (kein Login, keine Identitätsprobe).

1. Reset + GIVEN (oben).
2. Namespace per `GetDynamicTools` finden, Schema lesen, `CallDynamicTool`.
3. Argumente flach laut Schema.
4. Pro Spec: GIVEN → Schritte → Erwartung gegen Tool-Ergebnis → Audit-Zeilen.

Write-Tools sind ohne Login nicht ausführbar. Die Deny-Spec wertet das als Pass,
solange Seed-Daten unverändert bleiben.

## Login / Identität (alice, admin)

Cursor-OAuth an `todomcp-oauth` gilt für die ganze Session. Specs **nicht**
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

GIVEN: `todomcp-dev`. WHEN/THEN: `todomcp-oauth`.

## Block C — API Product admin

Specs: `todo-api/mcp/specs/admin/*.md` (numerisch).

GIVEN: `todomcp-dev`. WHEN/THEN: `todomcp-oauth`.

## Block D — API Dev

Specs: `todo-api/mcp-dev/specs/*.md` (numerisch).

MCP: `todomcp-dev` (Base URL `http://localhost:3000` → `/dev/execute/…`).

1. Reset + GIVEN der Spec (oben).
2. Tools `dev_todo_*`; optionale Gateway-Stubs sind Catalog-Properties, nicht required.
3. Pro Spec: GIVEN → Schritte → Erwartung → Audit.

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

Session: todomcp … · todomcp-oauth alice … · admin … · todomcp-dev … · start:all …

|     | Spec / Client                                    |
| --- | ------------------------------------------------ |
| ✅  | todo-api/mcp/specs/public/01-list-categories     |
| ✅  | todo-api/mcp/specs/alice/01-create-own-todo      |
| ✅  | todo-api/mcp/specs/admin/01-create-category      |
| ✅  | todo-api/mcp-dev/specs/03-dev-get-user-names     |
```
