# 03 Todos einer Kategorie listen (public)

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api` (stdio, kein Login). Block: public.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-public-03-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice", "description": "alice item", "categoryId": "cat-work", "dueDate": "2026-01-02", "assignee": "alice", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-bob", "description": "bob item", "categoryId": "cat-work", "dueDate": "2026-01-01", "assignee": "bob", "credential": "todo-dev" }`.

Schritte:

1. Lies die Todos der Kategorie `cat-work` mit getAllTodos.

Erwartung:
Schritt 1 gelingt ohne Login.
`todoList` enthält genau zwei Elemente, sortiert nach dueDate aufsteigend.
Das erste Element hat id `todo-bob`, description `bob item`, done false, dueDate `2026-01-01` und assignee `bob`.
Das zweite Element hat id `todo-alice`, description `alice item`, done false, dueDate `2026-01-02` und assignee `alice`.
