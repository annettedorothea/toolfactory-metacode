# 06 Toggle-all und Clear-done auf allen Todos

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-06-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-mix", "name": "mix", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice", "description": "alice open", "categoryId": "cat-mix", "dueDate": "2026-02-01", "assignee": "alice", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob", "description": "bob done", "categoryId": "cat-mix", "dueDate": "2026-02-02", "assignee": "bob", "credential": "todo-dev" }`.
5. Rufe `dev_todo_toggleTodo` auf mit `{ "id": "seed-toggle-bob", "todoId": "todo-bob", "credential": "todo-dev" }`.

Schritte:

1. Schalte alle Todos der Kategorie `cat-mix` mit toggleAll um.
2. Lies die Todos der Kategorie `cat-mix`.
3. Rufe clearDone für `cat-mix` auf.
4. Lies die Todos der Kategorie `cat-mix`.
5. Schalte alle Todos der leeren Kategorie `cat-mix` mit toggleAll um.
6. Lies die Todos der Kategorie `cat-mix`.

Erwartung:
Nach Schritt 1 sind beide Todos done true (alice und bob).
Schritt 3 löscht beide erledigten Todos.
Schritt 4: todoList ist leer.
Schritt 5 gelingt.
Schritt 6: todoList ist leer.
