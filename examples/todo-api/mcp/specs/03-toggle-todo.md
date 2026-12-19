# 03 Todo umschalten

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-03-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "demo-api-key" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-a", "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02" }`.

Schritte:

1. Schalte das Todo "todo-a" um.
2. Lies die Todos der Kategorie "cat-work".
3. Schalte das Todo "todo-a" erneut um.
4. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200. todo.done ist true.
Schritt 2 zeigt todo-a mit done true.
Schritt 3 antwortet mit Status 200. todo.done ist false.
Schritt 4 zeigt todo-a mit done false.
