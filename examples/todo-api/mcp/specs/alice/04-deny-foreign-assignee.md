# 04 Fremden Assignee ablehnen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-04-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lege ein Todo an mit createTodo. Körper `{ "description": "for bob", "categoryId": "cat-work", "assignee": "bob" }`.
2. Lies die Todos der Kategorie `cat-work`.

Erwartung:
Schritt 1 schlägt fehl (HTTP 403, `assignee_mismatch`).
Schritt 2: todoList ist leer.
