# 05 Fremde Todos ändern

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-05-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice", "description": "alice item", "categoryId": "cat-work", "dueDate": "2026-01-02", "assignee": "alice", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob", "description": "bob item", "categoryId": "cat-work", "dueDate": "2026-01-01", "assignee": "bob", "credential": "todo-dev" }`.

Schritte:

1. Schalte `todo-alice` mit toggleTodo um.
2. Ändere `todo-bob` mit updateTodo (`{ "todoId": "todo-bob", "description": "bob edited", "dueDate": "2026-01-01" }`).
3. Lies die Todos der Kategorie `cat-work`.
4. Lösche `todo-alice` mit deleteTodo.
5. Lies die Todos der Kategorie `cat-work`.

Erwartung:
Schritt 1 gelingt. todo.done ist true, assignee bleibt `alice`.
Schritt 2 gelingt.
Schritt 3: `todo-alice` done true; `todo-bob` description `bob edited`, assignee `bob`.
Schritt 4 gelingt.
Schritt 5: nur noch `todo-bob`.
