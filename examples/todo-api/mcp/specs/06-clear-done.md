# 06 Erledigte Todos löschen

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-06-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "demo-api-key" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-a", "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-b", "description": "buy bread", "categoryId": "cat-work", "dueDate": "2026-01-01" }`.

Schritte:

1. Schalte Todo "todo-b" um (done).
2. Rufe clearDone mit categoryId "cat-work" auf.
3. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 2 antwortet mit Status 200 und leerem Körper.
Schritt 3 enthält nur noch todo-a.
