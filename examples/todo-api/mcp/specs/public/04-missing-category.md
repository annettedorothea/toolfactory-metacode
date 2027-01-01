# 04 Fehlende Kategorie lesen (public)

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api` (stdio, kein Login). Block: public.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-public-04-reset" }`.

Schritte:

1. Lies die Todos der Kategorie `missing` mit getAllTodos.

Erwartung:
Schritt 1 schlägt fehl (HTTP 400). Der Fehlertext enthält `category missing does not exist.`
