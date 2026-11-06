---
name: run-specs
description: >-
    Runs the numbered specs in specs/ through the todomcp MCP tools. Use when
    the user asks to run, execute, or check the specs, or says "führe die specs aus".
---

# Specs ausführen

Lies `specs/NN-*.md` in numerischer Reihenfolge und führe aus, was dort steht. Die Spec nennt die Aufrufe und dass sie über MCP laufen. Rufe sie als Tools des MCP-Servers `todomcp` auf. Nicht curl, fetch oder `npm test`.

## MCP

1. Schema des Servers `todomcp` lesen (Namespace per `GetDynamicTools` finden), dann die Tools aufrufen.
2. Argumente flach laut Tool-Schema (wie in der Spec): Query- und Body-Felder als Top-Level-Keys. Nicht unter `body`, `pathParams` oder `query` schachteln.
3. Die Basis-URL steht in der MCP-Config als `TODOMVC_METACODE_BASE_URL`: Metacode-Root → `.cursor/mcp.json`; Workspace = `examples/` → `.cursor/mcp.json` dort (`todo-mcp/out/...`). Davor eine frische API starten. Eine schon gefüllte Datenbank nicht wiederverwenden. Die Specs eines Laufs teilen sich diesen Server.

```bash
TODO_DB=:memory: PORT=3000 node out/adapters/http/start.js
```

Im `todo-api/`-Paket. `out/` bei Bedarf vorher bauen (`npm run build` unter `examples/`).

## Ablauf

Eine Spec vollständig, dann die nächste. Eine Vorbereitung in der Spec stellt die Voraussetzung her und ist kein Schritt: ausführen, nicht gegen die Erwartung der Schritte prüfen.

## Ergebnis

Status und Körper aus der Erwartung mit dem Tool-Ergebnis vergleichen.

- Erfolg: der Text-Content ist das JSON des Körpers (z. B. `{ "category": … }`, `{ "todo": … }`, `{ "todoList": … }`). Ein leerer HTTP-Körper wird als JSON `null` geliefert.
- Fehlerstatus: das Tool liefert `isError`. Der Text hat die Form `HTTP <status> <METHOD> <path>: <body>` (Body-Snippet kann fehlen). Das ist der erwartete Ausgang, wenn die Spec diesen Status nennt, und kein Abbruch des Laufs.

Pro Spec Pass oder Fail melden. Bei Fail Schritt, Erwartung und tatsächliches Ergebnis nennen.
