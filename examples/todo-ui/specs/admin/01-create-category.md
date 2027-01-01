# 01 Kategorie anlegen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: admin.

Voraussetzung: Login über die UI als admin.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-admin-01-reset" }`.
2. Rufe `reloadApp` auf. `loginAs` admin.

Schritte:

1. Lege die Kategorie `work` mit `createCategory` an.
2. Lies `getCategoryView`.
3. Wähle `work` mit `selectCategoryAdmin` (categoryId aus Schritt 2).
4. Lies `getTodoView`.

Erwartung:
Schritt 1 gelingt.
Schritt 2: `canManageCategories` ist true. Die Liste enthält `defaultCategory` und `work`.
Schritt 3 gelingt.
Schritt 4: `visibleTodos` ist leer. `categoryName` ist `work`.
