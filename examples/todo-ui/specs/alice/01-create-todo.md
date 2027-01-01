# 01 Eigenes Todo anlegen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: API, IdP und Todo UI laufen. Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-01-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "ui-alice-01-cat", "name": "work", "credential": "todo-dev" }`.
3. Rufe `reloadApp` auf `todo-ui` auf.
4. Rufe `loginAs` auf mit `{ "user": "alice" }`.
5. Lies `getCategoryView` und notiere die `categoryId` von `work`.
6. Rufe `selectCategory` auf mit dieser `categoryId`.

Schritte:

1. Lege ein Todo an mit `createTodo` und `{ "description": "Milch" }`.
2. Lies die Todo-Liste mit `getTodoView`.
3. Lies die Shell mit `getShellView`.

Erwartung:
Schritt 1 gelingt.
Schritt 2: `loggedIn` ist true. `visibleTodos` enthält genau ein Todo mit description `Milch`, done false und assignee `alice`.
Schritt 3: `loggedIn` ist true. `sessionLabel` enthält `alice`.
