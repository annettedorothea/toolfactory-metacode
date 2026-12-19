# 01 Kategorie anlegen

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar (`npm run start:all` bzw. `npm run api`).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-01-reset" }`.

Schritte:

1. Lege die Kategorie "work" an, indem createCategory mit dem Körper `{ "name": "work" }` und dem Query-Parameter uuid "cat-work" aufgerufen wird (Auth: Product-MCP liefert demo-api-key über resolveCredential).
2. Lies die Todos der Kategorie mit getAllTodos und dem Query-Parameter categoryId "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200.
Der Körper von Schritt 1 ist ein JSON-Objekt `{ "category": { "categoryId": "cat-work", "name": "work" } }`.
Schritt 2 antwortet mit Status 200.
Der Körper von Schritt 2 ist ein JSON-Objekt, dessen Eigenschaft todoList ein leeres Array ist.
