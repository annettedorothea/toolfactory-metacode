# 02 Kategorie ein zweites Mal anlegen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-02-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lege die Kategorie `work` erneut mit createCategory an (`{ "name": "work" }`).

Erwartung:
Schritt 1 schlägt fehl (HTTP 409). Text enthält `category name work already exists.`
