---
name: run-specs
description: >-
    Runs example MCP specs: product todomcp API specs fully via tools, then
    todo-web Dev/Sim specs semi-automated (browser tab + MCP + visual check)
    for Vue and Vanilla. Reports a compact chat audit. Use when the user asks
    to run/execute/check specs, says "führe die specs aus", or release step 3.
---

# Specs ausführen

Zwei Blöcke in dieser Reihenfolge (Release und „Specs ausführen“):

1. **API Product** — vollautomatisch über MCP `todomcp`
2. **Web Dev + Web Sim** — halbautomatisch, je **Vue und Vanilla**

Zusätzlich nur wenn der User explizit will:

- `todo-api/mcp-dev/specs/` → `todomcp-dev` + `npm run api:dev`
- `todo-api/mcp-sim/specs/` → `todomcp-sim` + `npm run api:sim`

**Nicht** curl/fetch/HTTP-Fallback. **Nicht** Playwright-headless für Specs
(das bleibt `smoke:mcp` / e2e). Fehlt MCP/API/FE → User bitten zu starten
(siehe Rule `specs-via-mcp`), nicht selbst umbiegen.

## Voraussetzung (Block A + B)

User startet den Demo-Stack (Repo-Root oder `examples/`):

```sh
npm run start:all
```

Das bringt Product/Dev/Sim-API und Vue/Vanilla (normal/dev/sim). Einzelne
`npm run api` / `vue:dev` reichen für einen Teil-Lauf, sind aber nicht der
Default für Release / volles `run-specs`.

MCP-Server laut Spec aktiv (`todomcp`, Web-MCPs, …).

### Clean-Check **vor** den Specs

**Bevor** Block A (und erneut sinnvoll vor Block B, falls die Product-API
zwischenzeitlich verschmutzt wurde) per MCP prüfen — nicht spekulieren:

1. `getAllCategories` → nur `defaultCategory` (keine Spec-Kategorien wie
   `work` / `mix` / `office`).
2. `getAllTodos` auf der Default-`categoryId` → `todoList: []`.

Ist die DB nicht clean → **stoppen**, User bitten Product-API frisch zu
starten (z. B. `start:all` neu bzw. nur `api` neu nach `kill:all`). Keine
Specs auf verschmutzter Memory-DB fortsetzen, keine „Aufräum-Deletes“ als
Ersatz für frisch.

## Block A — API Product

Specs: `todo-api/mcp/specs/*.md` (numerisch).

MCP: `todomcp` (`TODOMVC_METACODE_BASE_URL=http://localhost:3000/api`).

1. Clean-Check (oben) → nur dann weiter.
2. Namespace per `GetDynamicTools` finden, Schema lesen, `CallDynamicTool`.
3. Argumente flach laut Schema. Bei Queries ohne Domain-Params mindestens
   Journal-`id` mitschicken (leerer Body → `invalid JSON`).
4. Pro Spec: Schritte → Erwartung gegen Tool-Ergebnis → Audit-Zeilen.

## Block B — Web (halbautomatisch)

Specs:

- `todo-web/mcp-dev/specs/` → `todomcp-vue-dev` **und** `todomcp-vanilla-dev`
- `todo-web/mcp-sim/specs/` → `todomcp-vue-sim` **und** `todomcp-vanilla-sim`

Voraussetzung: `start:all` (oder die genannten FE-URLs erreichbar). Product-API
sollte fürs UI clean bzw. unkritisch sein; wenn Specs Annahmen über leere
Listen machen, Clean-Check wie oben.

Pro Spec-Datei **beide** Clients nacheinander. Ablauf **pro Client**:

1. Fehlt FE/MCP → Startbefehl / MCP aktivieren, stoppen.
2. URL nennen (aus der Spec-Tabelle) → User öffnet Tab → auf **ok** warten
   (Alias: weiter / continue / passt).
3. MCP-Call laut Spec.
4. Sichtprüfung: erwartetes UI (User bestätigt mit **ok** / Fail melden,
   oder Agent prüft im offenen Tab, wenn möglich).
5. Audit für diesen Client, dann nächster Client / nächste Spec.

Agent-Prompts kurz halten: nach URL bzw. Sicht jeweils nur um **ok** bitten.

Reihenfolge empfohlen: Vue Dev → Vanilla Dev → Vue Sim → Vanilla Sim
(innerhalb der Spec-Dateien numerisch).

## Bewertung

- **Pass**: Erwartung erfüllt (API: Tool-Body; Web: MCP ok **und** Sicht ok).
- **Fail**: Erwartung verfehlt (nicht „Server fehlt“).
- **Hinweis**: MCP-Namespace oder Host nicht erreichbar; DB nicht clean.

## Audit

Kompakt im Chat. Pro Spec (bzw. pro Web-Client) Call-Zeilen + ✅/❌, dann
Gesamturteil. Siehe Rule `specs-via-mcp`.

Am Ende ein Blick-Urteil über den ganzen Lauf:

```markdown
# Specs-Audit <timestamp>

**Alles grün** — N Specs (+ Web-Clients)

Session: todomcp … · Web-MCPs … · start:all …

|     | Spec / Client                                    |
| --- | ------------------------------------------------ |
| ✅  | todo-api/mcp/specs/01-create-category            |
| ✅  | todo-web/…/01-dev-new-todo-changed (vue-dev)     |
| ✅  | todo-web/…/01-dev-new-todo-changed (vanilla-dev) |
```
