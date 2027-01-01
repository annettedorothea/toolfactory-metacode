# 03 Toggle-all und Clear-done nur eigene Todos

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-03-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-mix", "name": "mix", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice-open", "description": "alice open", "categoryId": "cat-mix", "dueDate": "2026-02-01", "assignee": "alice", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice-done", "description": "alice done", "categoryId": "cat-mix", "dueDate": "2026-02-02", "assignee": "alice", "credential": "todo-dev" }`.
5. Rufe `dev_todo_toggleTodo` auf mit `{ "id": "seed-toggle-alice-done", "todoId": "todo-alice-done", "credential": "todo-dev" }`.
6. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob-open", "description": "bob open", "categoryId": "cat-mix", "dueDate": "2026-02-03", "assignee": "bob", "credential": "todo-dev" }`.
7. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob-done", "description": "bob done", "categoryId": "cat-mix", "dueDate": "2026-02-04", "assignee": "bob", "credential": "todo-dev" }`.
8. Rufe `dev_todo_toggleTodo` auf mit `{ "id": "seed-toggle-bob-done", "todoId": "todo-bob-done", "credential": "todo-dev" }`.

Schritte:

1. Schalte alle Todos der Kategorie `cat-mix` mit toggleAll um.
2. Lies die Todos der Kategorie `cat-mix`.
3. Schalte alle Todos der Kategorie `cat-mix` erneut mit toggleAll um.
4. Lies die Todos der Kategorie `cat-mix`.
5. Rufe clearDone für `cat-mix` auf.
6. Lies die Todos der Kategorie `cat-mix`.

Erwartung:
Nach Schritt 1 sind beide Alice-Todos done true. Bob-Todos unverändert (`todo-bob-open` done false, `todo-bob-done` done true).
Nach Schritt 3 sind beide Alice-Todos done false. Bob-Todos unverändert.
Nach Schritt 5 ist kein Alice-Todo gelöscht (beide offen). `todo-bob-done` bleibt, weil fremd.
Schritt 6 enthält `todo-alice-open`, `todo-alice-done`, `todo-bob-open` und `todo-bob-done`.
Alle vier Todos bleiben sichtbar.
