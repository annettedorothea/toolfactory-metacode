# 10 Kategorie umbenennen und löschen

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-10-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "demo-api-key" }`.
3. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-mix", "name": "mix", "credential": "demo-api-key" }`.
4. Rufe `dev_todo_createTodo` auf mit `{ "id": "m1", "description": "open", "categoryId": "cat-mix", "dueDate": "2026-02-01" }`.

Schritte:

1. Benenne die Kategorie "cat-work" um auf "office" (`{ "categoryId": "cat-work", "name": "office" }`).
2. Lösche die Kategorie "cat-mix" (`categoryId` Query-Parameter).
3. Lies die Todos der Kategorie "cat-mix".

Erwartung:
Schritt 1 antwortet mit Status 200 und `{ "category": { "categoryId": "cat-work", "name": "office" } }`.
Schritt 2 antwortet mit Status 200 und leerem Körper. Alle Todos in cat-mix sind ebenfalls gelöscht.
Schritt 3 antwortet mit Status 400. Der Körper ist der Fehler `category cat-mix does not exist.`
