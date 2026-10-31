---
name: run-specs
description: >-
  Runs the numbered specs in specs/ through the todomcp MCP tools. Use when
  the user asks to run, execute, or check the specs, or says "führe die specs aus".
---

# Specs ausführen

Lies `specs/NN-*.md` in numerischer Reihenfolge und führe aus, was dort steht. Die Spec nennt die Aufrufe und dass sie über MCP laufen. Rufe sie als Tools des MCP-Servers `todomcp` auf. Nicht curl, fetch oder `npm test`.

## MCP

1. Schema des Servers `todomcp` lesen (in diesem Workspace der Namespace `project-0-todo-todomcp`), dann die Tools aufrufen.
2. Ein Query-Parameter aus der Spec ist ein Top-Level-Argument. Ein Körper steht in `body`. Nicht unter `pathParams` oder `query` schachteln.
3. Die Basis-URL steht in `.cursor/mcp.json` (`TODOMVC_METACODE_BASE_URL`). Davor eine frische API starten. Eine schon gefüllte Datenbank nicht wiederverwenden. Die Specs eines Laufs teilen sich diesen Server.

```bash
TODO_DB=:memory: PORT=3000 node out/adapters/http/start.js
```

Im Example-Root. `out/` bei Bedarf vorher bauen.

## Ablauf

Eine Spec vollständig, dann die nächste. Eine Vorbereitung in der Spec stellt die Voraussetzung her und ist kein Schritt: ausführen, nicht gegen die Erwartung der Schritte prüfen.

## Ergebnis

Status und Körper aus der Erwartung mit dem Tool-Ergebnis vergleichen.

- Erfolg: der Text-Content ist das JSON des Körpers. Ein leerer Körper mit Status 200 ist `{ "kind": "empty", "status": 200 }`.
- Fehlerstatus: das Tool liefert `isError`. Der Text hat die Form `HTTP <status> while invoking <tool>. Response body: <text>`. Das ist der erwartete Ausgang, wenn die Spec diesen Status nennt, und kein Abbruch des Laufs.

Pro Spec Pass oder Fail melden. Bei Fail Schritt, Erwartung und tatsächliches Ergebnis nennen.
