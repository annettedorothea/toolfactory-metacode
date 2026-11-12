# 10 Kategorie umbenennen und löschen

Ausführung: über MCP.

Voraussetzung: Kategorie "cat-work" (name "work") und "cat-mix" (name "mix", mit Todos) existieren.

Schritte:

1. Benenne die Kategorie "cat-work" um auf "office" (`{ "categoryId": "cat-work", "name": "office" }`).
2. Lösche die Kategorie "cat-mix" (`categoryId` Query-Parameter).
3. Lies die Todos der Kategorie "cat-mix".

Erwartung:
Schritt 1 antwortet mit Status 200 und `{ "category": { "categoryId": "cat-work", "name": "office" } }`.
Schritt 2 antwortet mit Status 200 und leerem Körper. Alle Todos in cat-mix sind ebenfalls gelöscht.
Schritt 3 antwortet mit Status 200 und `{ "todoList": null }`.
