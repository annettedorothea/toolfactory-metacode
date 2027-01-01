# 06 Kategorie-Schreiben ablehnen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-06-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lege die Kategorie `locked` mit createCategory an (`{ "name": "locked" }`).
2. Benenne `cat-work` um mit updateCategory (`{ "categoryId": "cat-work", "name": "office" }`).
3. Lösche `cat-work` mit deleteCategory.
4. Lies die Kategorien mit getAllCategories.

Erwartung:
Schritte 1–3 schlagen fehl (HTTP 403, `admin_required`).
Schritt 4 gelingt. Die Liste enthält `defaultCategory` und `work`, nicht `locked`. `cat-work` heißt weiter `work`.
