# 02 Eigenes Todo togglen, ändern, löschen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-02-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-a", "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02", "assignee": "alice", "credential": "todo-dev" }`.

Schritte:

1. Schalte `todo-a` mit toggleTodo um.
2. Lies die Todos der Kategorie `cat-work`.
3. Schalte `todo-a` erneut um.
4. Lies die Todos der Kategorie `cat-work`.
5. Aktualisiere `todo-a` mit updateTodo (`{ "todoId": "todo-a", "description": "buy oat milk", "dueDate": "2026-01-02" }`).
6. Lies die Todos der Kategorie `cat-work`.
7. Lösche `todo-a` mit deleteTodo.
8. Lies die Todos der Kategorie `cat-work`.

Erwartung:
Schritt 1 gelingt. todo.done ist true.
Schritt 2 zeigt `todo-a` mit done true und assignee `alice`.
Schritt 3 gelingt. todo.done ist false.
Schritt 4 zeigt `todo-a` mit done false.
Schritt 5 gelingt.
Schritt 6 zeigt `todo-a` mit description `buy oat milk` und dueDate `2026-01-02`.
Schritt 7 gelingt.
Schritt 8: todoList ist leer.
