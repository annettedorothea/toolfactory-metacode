# 03 Schreiben ohne Login

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-ui`. Block: public.

Voraussetzung: API und Todo UI laufen. Kein Login.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-public-03-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "ui-public-03-cat", "name": "work", "credential": "todo-dev" }`.
3. Lies die `categoryId` von `work` über `dev_todo_getAllCategories`.
4. Rufe `dev_todo_createTodo` auf mit description `seeded`, dieser `categoryId`, assignee `alice`, credential `todo-dev`. Notiere die Todo-`id`.
5. Rufe `reloadApp` auf. Wähle `work` mit `selectCategory`.

Schritte:

1. Versuche `createTodo` mit `{ "description": "no login" }`.
2. Versuche `toggleTodo` mit der geseedeten Todo-`id`.
3. Versuche `createCategory` mit `{ "name": "locked" }`.
4. Lies `getTodoView` und `getCategoryView`.

Erwartung:
Schritte 1–3 schlagen fehl (Control fehlt oder Timeout).
Schritt 4: die Todo-Liste enthält `seeded` unverändert. Die Kategorien enthalten `defaultCategory` und `work`, nicht `locked`.
