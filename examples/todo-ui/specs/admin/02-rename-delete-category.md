# 02 Kategorie umbenennen und löschen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: admin.

Voraussetzung: Login über die UI als admin.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-admin-02-reset" }`.
2. Lege Kategorien `work` und `mix` per Dev an.
3. Lege in `mix` ein Todo `open` für alice an.
4. Rufe `reloadApp` auf. `loginAs` admin.
5. Lies `getCategoryView` und notiere die `categoryId`s von `work` und `mix`.

Schritte:

1. Benenne `work` mit `renameCategory` um auf `office`. Lies `getCategoryView`.
2. Lösche `mix` mit `deleteCategory`. Lies `getCategoryView`.

Erwartung:
Schritt 1: die Liste enthält `office`, nicht `work`.
Schritt 2: die Liste enthält weder `mix` noch das Todo aus `mix`. `office` bleibt.
