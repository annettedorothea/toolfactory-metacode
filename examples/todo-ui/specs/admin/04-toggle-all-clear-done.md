# 04 Toggle-all und Clear-done als admin

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: admin.

Voraussetzung: Login über die UI als admin.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-admin-04-reset" }`.
2. Lege Kategorie `mix` an. Notiere die `categoryId`.
3. Lege `alice open` für alice und `bob done` für bob an. Schalte `bob done` per Dev um.
4. Rufe `reloadApp` auf. `loginAs` admin. `selectCategoryAdmin` auf `mix`.

Schritte:

1. Rufe `toggleAll` auf. Lies `getTodoView`.
2. Rufe `clearDone` auf. Lies `getTodoView`.

Erwartung:
Nach Schritt 1 sind beide Todos done true.
Nach Schritt 2 ist `visibleTodos` leer.
