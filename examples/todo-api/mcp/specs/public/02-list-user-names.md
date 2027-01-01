# 02 Assignee-Namen listen (public)

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api` (stdio, kein Login). Block: public.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-public-02-reset" }`.

Schritte:

1. Lies die User-Namen mit getUserNames.

Erwartung:
Schritt 1 gelingt ohne Login.
`names` ist genau `["alice", "bob", "admin"]` (Reihenfolge egal).
