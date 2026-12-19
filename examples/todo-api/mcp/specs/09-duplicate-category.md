# 09 Kategorie ein zweites Mal anlegen

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-09-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "demo-api-key" }`.

Schritte:

1. Lege die Kategorie "work" erneut an (`{ "name": "work" }`).

Erwartung:
Der Aufruf antwortet mit Status 409.
Der Körper enthält den Fehler `category name work already exists`.
