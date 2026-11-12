# 02 Sim: Todo mit Assignee anlegen

Ausführung: über MCP `todomcp-sim` (API mit `npm run api:sim`, Port 3002).

Voraussetzung: Sim-API erreichbar. `createTodo` braucht keinen Gateway-Stub; Assignee ist freier Text (keine Validierung gegen User-Liste).

Schritte:

1. Rufe `sim_todo_getAllCategories` auf und notiere die `categoryId` der Default-Kategorie.
2. Rufe `sim_todo_createTodo` auf mit:
   `{ "description": "sim assigned", "categoryId": "<id aus Schritt 1>", "assignee": "SimAda", "id": "todo-sim-ada" }`
3. Rufe `sim_todo_getAllTodos` mit derselben `categoryId` auf.

Erwartung:
Schritt 2 antwortet mit Status 200; `todo.assignee` ist `"SimAda"`.
Schritt 3 listet das Todo mit `assignee: "SimAda"`.
