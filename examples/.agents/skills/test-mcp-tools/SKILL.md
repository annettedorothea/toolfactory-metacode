---
name: test-mcp-tools
description: >-
    Smoke-tests every tool on the todomcp example MCP server from .cursor/mcp.json:
    discover the namespace, call each tool (skip mcp_auth as a result row), and
    report a short chat table. Use when the user asks to test MCP servers/tools,
    says "teste alle MCP", "smoke test examples", or wants a tools audit.
---

# Example-MCP-Tools smoke-testen

Rufe **jedes Tool** des aktiven Example-MCP-Servers auf (nicht die Specs unter
`todo-api/specs/`; dafür `run-specs`). Nur Chat-Ausgabe, keine Audit-Datei.

## Server

Quellen: `.cursor/mcp.json` und sichtbare Namespaces, deren Name `todomcp` enthält.

| Server    | Transport | Auth / Fixture                                     |
| --------- | --------- | -------------------------------------------------- |
| `todomcp` | stdio     | public; Upstream HTTP API auf `localhost:3000/api` |

Voraussetzung: frische Todo-API mit leerer DB (kein wiederverwendetes `todo.sqlite`).
Im Workspace `examples/` beendet `npm start` Listener auf API- und UI-Port und
startet API `:memory:` + Vue neu:

```sh
npm start
```

Cursor startet `todomcp` aus `.cursor/mcp.json` (`todo-mcp/out/.../main.js`,
`TODOMVC_METACODE_BASE_URL=http://localhost:3000/api`).

`mcp_auth` nie als Ergebniszeile zählen.

## Ablauf

1. `GetDynamicTools` für den `todomcp`-Namespace; Status `ready` / fehlt notieren.
2. Jedes Tool außer `mcp_auth` einmal mit flachen Schema-Args. Reihenfolge: read-only
   zuerst (`getAllTodos`), dann Mutationen. Erwartete Tools: `createCategory`,
   `createTodo`, `getAllTodos`, `toggleTodo`, `toggleAll`, `updateTodo`,
   `deleteTodo`, `clearDone` — **kein** `whoami`.
3. Mutationen mit erkennbaren Smoke-IDs/Beschreibungen; danach aufräumen wenn möglich
   (`deleteTodo` / `clearDone`). Keine Massen-Deletes.
4. Server/API fehlt → Hinweis, Rest weiterlaufen. Kein curl/fetch/`npm test`.

## Bewertung

- **Pass**: Tool antwortet erwartbar (HTTP/MCP ok, sinnvolle Payload).
- **Fail**: Tool erreichbar, aber Fehler ohne Fixture-Ursache.
- **Hinweis**: API down, MCP-Namespace fehlt, Build/`out/` fehlt.

## Ergebnis

Nur im Chat. Kurz: Urteil, Session-Zeile, dann immer die Tabelle — eine Zeile pro Tool
mit ✅ / ❌ / ⚠️. Kurzgrund nur bei ❌ und ⚠️.

```markdown
# MCP-Tools-Smoke <timestamp>

**Alles grün** — N Tools

Session: todomcp ready|fehlt · API :3000 ok|down

|     | Server · Tool         |
| --- | --------------------- |
| ✅  | todomcp · clearDone   |
| ✅  | todomcp · getAllTodos |
```

oder:

```markdown
# MCP-Tools-Smoke <timestamp>

**Nicht alles grün** — N ✅ · N ❌ · N ⚠️

Session: todomcp ready|fehlt · API :3000 ok|down

|     | Server · Tool                         |
| --- | ------------------------------------- |
| ✅  | todomcp · getAllTodos                 |
| ⚠️  | todomcp · createTodo — API :3000 down |
| ❌  | todomcp · tool — <ein Satz>           |
```

Sortierung: Tools alphabetisch. Zählung = Tools ohne `mcp_auth`.
