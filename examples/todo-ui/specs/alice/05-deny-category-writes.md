# 05 Kategorie-Schreiben als alice ablehnen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-05-reset" }`.
2. Lege Kategorie `work` an. Notiere die `categoryId`.
3. Rufe `reloadApp` auf. `loginAs` alice.

Schritte:

1. Versuche `createCategory` mit `{ "name": "locked" }`.
2. Versuche `renameCategory` mit der `work`-`categoryId` und name `office`.
3. Versuche `deleteCategory` mit der `work`-`categoryId`.
4. Lies `getCategoryView`.

Erwartung:
Schritte 1–3 schlagen fehl.
Schritt 4: die Liste enthält `defaultCategory` und `work`, nicht `locked`. `work` heißt weiter `work`. `canManageCategories` ist false.
