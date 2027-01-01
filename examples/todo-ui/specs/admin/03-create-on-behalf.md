# 03 Todos on behalf anlegen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: admin.

Voraussetzung: Login über die UI als admin.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-admin-03-reset" }`.
2. Lege Kategorie `work` per Dev an. Notiere die `categoryId`.
3. Rufe `reloadApp` auf. `loginAs` admin. `selectCategoryAdmin` auf `work`.

Schritte:

1. Lege ein Todo mit `createTodoAdmin` an: description `alice item`, assignee `alice`.
2. Lege ein Todo mit `createTodoAdmin` an: description `bob item`, assignee `bob`.
3. Lies `getTodoView`.

Erwartung:
Schritte 1 und 2 gelingen.
Schritt 3: `visibleTodos` enthält `alice item` mit assignee `alice` und `bob item` mit assignee `bob`. `canAssignOthers` ist true.
