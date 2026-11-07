---
name: run-specs
description: >-
    Runs all todo-api specs under todo-api/specs/ through the todomcp MCP tools
    and reports a compact chat audit: one glance verdict, one line per spec
    with ✅ / ❌ / ⚠️, and a one-line reason only for fails and hints.
    Use when the user asks to run, execute, or check the specs, says "führe die
    specs aus", or wants a specs audit.
---

# Specs ausführen

Lies und führe **alle** Specs unter `todo-api/specs/*.md` aus (numerisch). Die Spec
nennt Aufrufe über MCP. Rufe die Tools des Servers `todomcp` auf. Nicht curl,
fetch oder `npm test`.

## MCP

1. Server-Name = `todomcp` (Eintrag in `.cursor/mcp.json`). Namespace per
   `GetDynamicTools` finden (Name enthält `todomcp`). Schema lesen, dann
   `CallDynamicTool`. Fehlt der Server → **Hinweis**.
2. Argumente flach laut Tool-Schema (wie in der Spec): Query- und Body-Felder als
   Top-Level-Keys. Nicht unter `body`, `pathParams` oder `query` schachteln.
3. Basis-URL in der MCP-Config: `TODOMVC_METACODE_BASE_URL=http://localhost:3000/api`.
   Davor eine frische API starten. Eine schon gefüllte Datenbank nicht
   wiederverwenden. Die Specs eines Laufs teilen sich diesen Server.

```sh
npm start
```

Im Workspace `examples/`. `npm start` beendet Listener auf API- und UI-Port und
startet API `:memory:` + Vue neu.

## Ablauf

1. Pro Spec: Datei lesen → Schritte ausführen → Erwartung gegen Tool-Ergebnisse prüfen.
2. Vorbereitung in der Spec herstellen, nicht gegen die Schritt-Erwartung werten.
3. Eine Spec fertig, dann die nächste. Bei Fail/Hinweis weiterlaufen.

## Bewertung

Status und Körper aus der Erwartung mit dem Tool-Ergebnis vergleichen.

- Erfolg: der Text-Content ist das JSON des Körpers (z. B. `{ "category": … }`,
  `{ "todo": … }`, `{ "todoList": … }`). Ein leerer HTTP-Körper wird als JSON
  `null` geliefert.
- Fehlerstatus: das Tool liefert `isError`. Der Text hat die Form
  `HTTP <status> <METHOD> <path>: <body>` (Body-Snippet kann fehlen). Das ist der
  erwartete Ausgang, wenn die Spec diesen Status nennt, und kein Abbruch des Laufs.

- **Pass**: Erwartung erfüllt.
- **Fail**: Erwartung verfehlt und Ursache ist nicht „Server fehlt“.
- **Hinweis**: MCP-Namespace oder API nicht erreichbar.

## Ergebnis

Nur im Chat. Keine Audit-Datei. Keine Call-Liste, kein JSON, keine Erwartungspunkte bei Pass.

Zuerst das Blick-Urteil, dann eine Zeile pro Spec. Details nur bei ❌ und ⚠️: ein Satz, warum. Symbole: ✅ Pass, ❌ Fail, ⚠️ Hinweis.

Vorlage:

```markdown
# Specs-Audit <timestamp>

**Alles grün** — N Specs

Session: todomcp ready|fehlt · API :3000 ok|down

|     | Spec                                   |
| --- | -------------------------------------- |
| ✅  | todo-api/specs/01-create-category      |
| ✅  | todo-api/specs/02-create-todo-and-list |
```

oder, sobald etwas nicht passt:

```markdown
# Specs-Audit <timestamp>

**Nicht alles grün** — N ✅ · N ❌ · N ⚠️

Session: todomcp ready|fehlt · API :3000 ok|down

|     | Spec                                                                |
| --- | ------------------------------------------------------------------- |
| ✅  | todo-api/specs/01-create-category                                   |
| ⚠️  | todo-api/specs/02-… — API :3000 down                                |
| ❌  | todo-api/specs/09-duplicate-category — <ein Satz, welche Erwartung> |
```

Sortierung: Specs numerisch. Die Zählung im Urteil zählt Specs, nicht einzelne Erwartungspunkte.
