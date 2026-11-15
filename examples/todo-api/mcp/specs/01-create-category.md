# 01 Kategorie anlegen

Ausführung: über MCP `todomcp`.

Voraussetzung: Product-API erreichbar (`npm run start:all` bzw. `npm run api`,
Memory-DB). **DB clean:** nur `defaultCategory`, keine Todos in der Default-Kategorie
(Agent prüft das vor dem Spec-Lauf; sonst API neu starten).

Schritte:

1. Lege die Kategorie "work" an, indem createCategory mit dem Körper `{ "name": "work" }` und dem Query-Parameter uuid "cat-work" aufgerufen wird (Auth: Product-MCP liefert demo-api-key über resolveCredential).
2. Lies die Todos der Kategorie mit getAllTodos und dem Query-Parameter categoryId "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200.
Der Körper von Schritt 1 ist ein JSON-Objekt `{ "category": { "categoryId": "cat-work", "name": "work" } }`.
Schritt 2 antwortet mit Status 200.
Der Körper von Schritt 2 ist ein JSON-Objekt, dessen Eigenschaft todoList ein leeres Array ist.
