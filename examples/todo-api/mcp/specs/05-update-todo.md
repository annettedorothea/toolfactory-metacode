# 05 Todo aktualisieren

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-05-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "demo-api-key" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-a", "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02" }`.

Schritte:

1. Aktualisiere Todo "todo-a" mit dem Körper `{ "todoId": "todo-a", "description": "buy oat milk", "dueDate": "2026-01-02" }`.
2. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200 und leerem Körper.
Schritt 2 zeigt todo-a mit description "buy oat milk" und dueDate "2026-01-02".
