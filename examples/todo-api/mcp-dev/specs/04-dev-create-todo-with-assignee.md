# 04 Dev: Todo mit Assignee anlegen

Ausführung: über MCP `todomcp-dev` (gleiche API-Welt wie `todomcp`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar. `createTodo` braucht keinen Gateway-Stub; Assignee ist freier Text (keine Validierung gegen User-Liste).

Schritte:

1. Rufe `dev_todo_getAllCategories` mit `{ "id": "dev-assign-cats-1" }` auf und notiere die `categoryId` der Default-Kategorie.
2. Rufe `dev_todo_createTodo` auf mit:
   `{ "description": "dev assigned", "categoryId": "<id aus Schritt 1>", "assignee": "DevAda", "id": "todo-dev-ada" }`
3. Rufe `dev_todo_getAllTodos` mit `{ "categoryId": "<id aus Schritt 1>", "id": "dev-assign-list-1" }` auf.

Erwartung:
Schritt 2 antwortet mit Status 200; `todo.assignee` ist `"DevAda"`.
Schritt 3 listet das Todo mit `assignee: "DevAda"`.
