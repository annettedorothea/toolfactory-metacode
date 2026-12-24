# 01 UI: Seed per Dev-MCP, Todo sichtbar im UI

Ausführung: halbautomatisch — Seed über MCP `todomcp-dev`, Sichtprüfung im Browser (keine FE-MCP-Tools).

Voraussetzung: `npm run start:all` (API `:3000`, Vanilla `:5183`).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "web-01-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "web-seed-cats-1" }` auf und notiere die `categoryId` der Default-Kategorie.
3. Rufe `dev_todo_createTodo` auf mit:
   `{ "id": "todo-ui-seed", "description": "seeded via todomcp-dev", "categoryId": "<id aus GIVEN Schritt 2>", "assignee": "admin", "credential": "todo-dev" }`

When:

4. Öffne `http://127.0.0.1:5183` (Vanilla) und warte auf **ok**.

Then (Sichtprüfung):

- Vanilla: In der Liste der `defaultCategory` erscheint das Todo „seeded via todomcp-dev“.
