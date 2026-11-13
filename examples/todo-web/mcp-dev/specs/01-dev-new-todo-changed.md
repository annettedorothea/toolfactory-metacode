# 01 Web Dev: newTodoChanged

Halbautomatisch — **Vue und Vanilla** jeweils einmal.

| Client  | MCP                   | FE starten            | URL                   |
| ------- | --------------------- | --------------------- | --------------------- |
| Vue     | `todomcp-vue-dev`     | `npm run vue:dev`     | http://127.0.0.1:5174 |
| Vanilla | `todomcp-vanilla-dev` | `npm run vanilla:dev` | http://127.0.0.1:5184 |

Gemeinsam: API Dev (`api:dev`, `:3001`) — gleiche DB wie `todomcp-dev`.
Stack-Default: `npm run start:all`. Tab offen halten (WS-Bridge). Vor dem Lauf:
API-Dev-DB clean (siehe `run-specs` / `todomcp-dev`), sonst frisches `api:dev`.

## Ablauf (pro Client)

1. FE + API laufen; Agent nennt die URL → User öffnet sie im Browser → **weiter**.
2. Agent ruft `dev_todos_newTodoChanged` mit `{ "value": "smoke from mcp" }` auf (MCP-Tool).
3. **Sichtprüfung** (User oder Agent im offenen Tab): New-Todo-Feld zeigt `smoke from mcp`.
4. Ergebnis im Spec-Audit (MCP + Sicht) → nächster Client.

## Erwartung

- MCP-Call ohne Fehler (Bridge/HTTP 200).
- Draft-Text im New-Todo-Feld ist `smoke from mcp`.
