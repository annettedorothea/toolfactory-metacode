# 07 Fehlende Kategorie und fehlendes Todo

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-07-reset" }`.

Schritte:

1. Lege ein Todo mit createTodo an. Körper `{ "description": "orphan", "categoryId": "missing", "assignee": "admin" }`.
2. Schalte das Todo `no-such` um.
3. Schalte alle Todos der Kategorie `missing` um.
4. Entferne die erledigten Todos der Kategorie `missing`.
5. Lies die Todos der Kategorie `missing`.
6. Ändere die Beschreibung des Todos `no-such` auf `gone`.
7. Lösche das Todo `no-such`.

Erwartung:
Schritt 1 schlägt fehl (HTTP 400). Text enthält `category missing does not exist.`
Schritt 2 schlägt fehl (HTTP 400). Text enthält `todo with id no-such does not exist.`
Schritt 3 schlägt fehl (HTTP 400). Text enthält `category missing does not exist.`
Schritt 4 schlägt fehl (HTTP 400). Text enthält `category missing does not exist.`
Schritt 5 schlägt fehl (HTTP 400). Text enthält `category missing does not exist.`
Schritt 6 schlägt fehl (HTTP 400). Text enthält `todo with id no-such does not exist.`
Schritt 7 gelingt (fehlendes Todo bleibt beim Delete 200).
