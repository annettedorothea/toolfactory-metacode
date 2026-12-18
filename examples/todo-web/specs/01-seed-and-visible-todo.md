# 01 Web: Seed per Dev-MCP, Todo sichtbar im UI

Ausführung: halbautomatisch — Seed über MCP `todomcp-dev`, Sichtprüfung im Browser (keine FE-MCP-Tools).

Voraussetzung: `npm run start:all` (API `:3000`, Vue `:5173`, Vanilla `:5183`), saubere DB (nur `defaultCategory`, keine Todos).

Given:

1. Rufe `dev_todo_getAllCategories` mit `{ "id": "web-seed-cats-1" }` auf und notiere die `categoryId` der Default-Kategorie.
2. Rufe `dev_todo_createTodo` auf mit:
   `{ "id": "todo-web-seed", "description": "seeded via todomcp-dev", "categoryId": "<id aus Schritt 1>" }`

When:

3. Öffne `http://127.0.0.1:5173` (Vue) und warte auf **ok**.
4. Öffne `http://127.0.0.1:5183` (Vanilla) und warte auf **ok**.

Then (Sichtprüfung, je Client eigene Zeile):

- Vue: In der Liste der `defaultCategory` erscheint das Todo „seeded via todomcp-dev“.
- Vanilla: In der Liste der `defaultCategory` erscheint das Todo „seeded via todomcp-dev“.
