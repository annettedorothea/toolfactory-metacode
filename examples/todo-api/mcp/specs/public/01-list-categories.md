# 01 Kategorien listen (public)

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api` (stdio, kein Login). Block: public.

Voraussetzung: Product- und Dev-API erreichbar (`npm run start:all` bzw. `npm run api`).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-public-01-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lies die Kategorien mit getAllCategories.

Erwartung:
Schritt 1 gelingt ohne Login.
Die Liste enthält `defaultCategory` und `work` mit nicht-leeren `categoryId`s, sortiert nach name.
