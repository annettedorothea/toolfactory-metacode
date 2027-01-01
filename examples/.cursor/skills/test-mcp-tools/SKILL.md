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
`todo-api/mcp/specs/`; dafür `run-specs`). Nur Chat-Ausgabe, keine Audit-Datei.

## Server

Quellen: `.cursor/mcp.json` und sichtbare Namespaces, deren Name `todomcp` enthält.

| Server          | Transport          | Auth / Fixture                                        |
| --------------- | ------------------ | ----------------------------------------------------- |
| `todomcp`       | stdio              | public reads; Writes brauchen `todomcp-oauth` + Login |
| `todomcp-oauth` | HTTP oauth `:3070` | IdP alice/bob/admin; Portal-JWT nach Exchange         |

Voraussetzung: frische Todo-API mit leerer DB (kein wiederverwendetes `todo.sqlite`).
Im Workspace `examples/`:

```sh
npm run api
```

Cursor startet `todomcp` aus `.cursor/mcp.json` (`todo-api/mcp/src/.../module.json`,
`TODOMVC_METACODE_BASE_URL=http://localhost:3000/api`).

`mcp_auth` nie als Ergebniszeile zählen.

## Ablauf

1. `GetDynamicTools` für den `todomcp`-Namespace; Status `ready` / fehlt notieren.
2. Jedes Tool außer `mcp_auth` einmal mit flachen Schema-Args. Reihenfolge: read-only
   zuerst. `todomcp` ohne Login: `getAllCategories`, `getAllTodos`, `getUserNames`.
   Write-Tools nur auf `todomcp-oauth` nach Login. **kein** `whoami`.
3. Mutationen auf `todomcp-oauth` mit erkennbaren Smoke-IDs; danach aufräumen wenn
   möglich (`deleteTodo` / `clearDone`). Keine Massen-Deletes. Ohne Login Writes
   nicht auf `todomcp` erwarten.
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
