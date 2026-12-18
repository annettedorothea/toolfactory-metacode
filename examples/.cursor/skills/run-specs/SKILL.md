---
name: run-specs
description: >-
    Runs example MCP specs: product todomcp API specs, then todomcp-dev API Dev
    specs (pins / optional stubs), then todo-web half-automated UI specs (Dev
    seed + browser visual check) for Vue and Vanilla. Reports a compact chat
    audit. Use when the user asks to run/execute/check specs, says "führe die
    specs aus", or release step 3.
---

# Specs ausführen

Drei Blöcke in dieser Reihenfolge (Release und „Specs ausführen“):

1. **API Product** — vollautomatisch über MCP `todomcp`
2. **API Dev** — vollautomatisch über MCP `todomcp-dev` (Pins, optionale Stubs)
3. **UI** — halbautomatisch: Dev-Seed + Sichtprüfung, Vue **und** Vanilla

**Nicht** curl/fetch/HTTP-Fallback. **Nicht** Playwright-headless für Specs
(das bleibt `smoke:mcp` / e2e). Fehlt MCP/API/FE → User bitten zu starten
(siehe Rule `specs-via-mcp`), nicht selbst umbiegen.

## Voraussetzung

User startet den Demo-Stack (Repo-Root oder `examples/`):

```sh
npm run start:all
```

Das bringt eine API (`:3000`, Product + Dev) und Vue/Vanilla Product-UI.
Einzelne `npm run api` / `vue` reichen für einen Teil-Lauf, sind aber nicht der
Default für Release / volles `run-specs`.

MCP-Server `todomcp` und `todomcp-dev` aktiv (beide gegen `:3000`).

### Clean-Check **vor** den Specs und zwischen mutierenden Blöcken

**Bevor** Block A und erneut **bevor** Block B / C, wenn die eine DB dirty ist:

Pro Check (nicht spekulieren):

1. `getAllCategories` / `dev_todo_getAllCategories` → nur `defaultCategory`.
2. `getAllTodos` / `dev_todo_getAllTodos` auf Default-`categoryId` → `todoList: []`
   (Dev: mindestens Journal-`id` mitschicken).

Nicht clean → **stoppen**, User bitten frisch zu starten (`start:all` bzw. `api`
neu nach `kill:all`). Keine Aufräum-Deletes als Ersatz.

## Block A — API Product

Specs: `todo-api/mcp/specs/*.md` (numerisch).

MCP: `todomcp` (`TODOMVC_METACODE_BASE_URL=http://localhost:3000/api`).

1. Clean-Check (oben) → nur dann weiter.
2. Namespace per `GetDynamicTools` finden, Schema lesen, `CallDynamicTool`.
3. Argumente flach laut Schema. Bei Queries ohne Domain-Params mindestens
   Journal-`id` mitschicken (leerer Body → `invalid JSON`).
4. Pro Spec: Schritte → Erwartung gegen Tool-Ergebnis → Audit-Zeilen.

## Block B — API Dev

Specs: `todo-api/mcp-dev/specs/*.md` (numerisch).

MCP: `todomcp-dev` (Base URL `http://localhost:3000` → `/dev/execute/…`).

1. Clean-Check erneut (eine DB — nach Block A oft dirty → Restart bitten).
2. Tools `dev_todo_*`; optionale Gateway-Stubs sind Catalog-Properties, nicht required.
3. Pro Spec: Schritte → Erwartung → Audit.

## Block C — UI (halbautomatisch)

Specs: `todo-web/specs/*.md`.

Voraussetzung: `start:all` (Vue `:5173`, Vanilla `:5183`, API `:3000`). Clean-Check
über `todomcp-dev` vor dem Seed.

Pro Spec-Datei **beide** Clients nacheinander. Ablauf:

1. Fehlt API/FE/MCP → Startbefehl / MCP aktivieren, stoppen.
2. GIVEN laut Spec über `todomcp-dev` (Seed) — **kein** FE-Command-MCP.
3. URL nennen → User öffnet Tab → auf **ok** warten (Alias: weiter / continue / passt).
4. Sichtprüfung: erwartetes UI (User bestätigt mit **ok** / Fail melden,
   oder Agent prüft im offenen Tab, wenn möglich).
5. Audit für diesen Client, dann nächster Client / nächste Spec.

Agent-Prompts kurz halten: nach URL bzw. Sicht jeweils nur um **ok** bitten.

Reihenfolge empfohlen: Vue → Vanilla (innerhalb der Spec-Dateien numerisch).

## Bewertung

- **Pass**: Erwartung erfüllt (API: Tool-Body; UI: Seed ok **und** Sicht ok).
- **Fail**: Erwartung verfehlt (nicht „Server fehlt“).
- **Hinweis**: MCP-Namespace oder Host nicht erreichbar; DB nicht clean.

## Audit

Kompakt im Chat. Pro Spec (bzw. pro UI-Client) Call-Zeilen + ✅/❌, dann
Gesamturteil. Siehe Rule `specs-via-mcp`.

Am Ende ein Blick-Urteil über den ganzen Lauf:

```markdown
# Specs-Audit <timestamp>

**Alles grün** — N Specs (+ UI-Clients)

Session: todomcp … · todomcp-dev … · start:all …

|     | Spec / Client                                    |
| --- | ------------------------------------------------ |
| ✅  | todo-api/mcp/specs/01-create-category            |
| ✅  | todo-api/mcp-dev/specs/03-dev-get-user-names     |
| ✅  | todo-web/specs/01-seed-and-visible-todo (vue)    |
| ✅  | todo-web/specs/01-seed-and-visible-todo (vanilla)|
```
