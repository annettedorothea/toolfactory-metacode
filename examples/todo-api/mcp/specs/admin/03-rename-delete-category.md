# 03 Kategorie umbenennen und löschen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-03-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-mix", "name": "mix", "credential": "todo-dev" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "m1", "description": "open", "categoryId": "cat-mix", "dueDate": "2026-02-01", "assignee": "alice", "credential": "todo-dev" }`.

Schritte:

1. Benenne `cat-work` um auf `office` (`{ "categoryId": "cat-work", "name": "office" }`).
2. Lösche `cat-mix` mit deleteCategory.
3. Lies die Todos der Kategorie `cat-mix`.
4. Lies die Kategorien mit getAllCategories.

Erwartung:
Schritt 1 gelingt. Körper `{ "category": { "categoryId": "cat-work", "name": "office" } }`.
Schritt 2 gelingt. Todos in `cat-mix` sind mitgelöscht.
Schritt 3 schlägt fehl (HTTP 400). Text enthält `category cat-mix does not exist.`
Schritt 4 enthält `office`, nicht `work` und nicht `mix`.
