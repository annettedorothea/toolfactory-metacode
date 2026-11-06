# 01 Kategorie anlegen

Ausführung: über MCP.

Voraussetzung: der Server ist erreichbar.

Schritte:

1. Lege die Kategorie "work" an, indem createCategory mit dem Körper `{ "categoryId": "work" }` aufgerufen wird.
2. Lies die Todos der Kategorie "work" mit getAllTodos und dem Query-Parameter categoryId "work".

Erwartung:
Schritt 1 antwortet mit Status 200.
Der Körper von Schritt 1 ist ein JSON-Objekt `{ "category": { "categoryId": "work" } }`.
Schritt 2 antwortet mit Status 200.
Der Körper von Schritt 2 ist ein JSON-Objekt, dessen Eigenschaft todoList ein leeres Array ist.
