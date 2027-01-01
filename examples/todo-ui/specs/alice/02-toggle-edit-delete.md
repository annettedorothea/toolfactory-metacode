# 02 Eigenes Todo togglen, ändern, löschen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-02-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit name `work`, credential `todo-dev`.
3. Lies die `categoryId` von `work` über `dev_todo_getAllCategories`.
4. Rufe `dev_todo_createTodo` auf mit description `buy milk`, dieser `categoryId`, assignee `alice`, credential `todo-dev`. Notiere die Todo-`id`.
5. Rufe `reloadApp` auf. `loginAs` alice. `selectCategory` auf `work`.

Schritte:

1. Schalte das Todo mit `toggleTodo` um. Lies `getTodoView`.
2. Schalte dasselbe Todo erneut um. Lies `getTodoView`.
3. Ändere die Beschreibung mit `editTodo` auf `buy oat milk`. Lies `getTodoView`.
4. Lösche das Todo mit `deleteTodo`. Lies `getTodoView`.

Erwartung:
Schritt 1: das Todo hat done true.
Schritt 2: das Todo hat done false.
Schritt 3: description ist `buy oat milk`.
Schritt 4: `visibleTodos` ist leer.
