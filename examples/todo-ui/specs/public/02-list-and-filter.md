# 02 Liste und Filter ohne Login

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-ui`. Block: public.

Voraussetzung: API und Todo UI laufen. Kein Login.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-public-02-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "ui-public-02-cat", "name": "work", "credential": "todo-dev" }`.
3. Lies `dev_todo_getAllCategories` und notiere die `categoryId` von `work`.
4. Rufe `dev_todo_createTodo` auf mit description `open item`, derselben `categoryId`, assignee `alice`, credential `todo-dev`.
5. Rufe `dev_todo_createTodo` auf mit description `done item`, derselben `categoryId`, assignee `bob`, credential `todo-dev`. Notiere die Todo-`id`.
6. Rufe `dev_todo_toggleTodo` auf mit dieser Todo-`id` und credential `todo-dev`.
7. Rufe `reloadApp` auf `todo-ui` auf.
8. Lies `getCategoryView` und rufe `selectCategory` mit der `categoryId` von `work` auf.

Schritte:

1. Lies `getTodoView`.
2. Setze den Filter mit `filterOpen` und lies `getTodoView` sowie `getRouteView`.
3. Setze den Filter mit `filterDone` und lies `getTodoView`.
4. Setze den Filter mit `filterAll` und lies `getTodoView`.

Erwartung:
Schritt 1: `visibleTodos` enthält `open item` und `done item`. `loggedIn` ist false.
Schritt 2: `visibleTodos` enthält nur `open item`. `getRouteView.filter` ist `open`.
Schritt 3: `visibleTodos` enthält nur `done item`.
Schritt 4: `visibleTodos` enthält wieder beide Todos.
