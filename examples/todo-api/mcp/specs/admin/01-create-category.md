# 01 Kategorie anlegen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: IdP, API und todo-api-oauth-Host laufen. Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-01-reset" }`.

Schritte:

1. Lege die Kategorie `work` mit createCategory an (`{ "name": "work" }`).
2. Lies die Todos der Kategorie mit getAllTodos und der `categoryId` aus Schritt 1.
3. Lies die Kategorien mit getAllCategories.

Erwartung:
Schritt 1 gelingt. Körper `{ "category": { "categoryId": <nicht-leerer String>, "name": "work" } }`.
Schritt 2 gelingt. todoList ist leer.
Schritt 3 enthält `defaultCategory` und `work`.
