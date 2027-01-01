# 05 Fremde Todos (bob) nicht ändern

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-05-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob", "description": "bob item", "categoryId": "cat-work", "dueDate": "2026-01-01", "assignee": "bob", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice", "description": "alice item", "categoryId": "cat-work", "dueDate": "2026-01-02", "assignee": "alice", "credential": "todo-dev" }`.

Schritte:

1. Lies die Todos der Kategorie `cat-work`.
2. Schalte `todo-bob` mit toggleTodo um.
3. Ändere `todo-bob` mit updateTodo (`{ "todoId": "todo-bob", "description": "stolen" }`).
4. Lösche `todo-bob` mit deleteTodo.
5. Lies die Todos der Kategorie `cat-work`.

Erwartung:
Schritt 1 gelingt. Beide Todos sind sichtbar, inkl. assignee `bob` und `alice`.
Schritte 2–4 schlagen fehl (HTTP 403, `todo_mismatch`).
Schritt 5: `todo-bob` ist unverändert (description `bob item`, done false, assignee `bob`). `todo-alice` ist unverändert.
