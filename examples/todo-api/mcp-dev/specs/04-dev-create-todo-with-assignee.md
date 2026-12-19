# 04 Dev: Todo mit Assignee anlegen

Ausführung: über MCP `todomcp-dev` (gleiche API-Welt wie `todomcp`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar. `createTodo` braucht keinen Gateway-Stub; Assignee ist freier Text (keine Validierung gegen User-Liste).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "dev-04-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "dev-assign-cats-1" }` auf und notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Rufe `dev_todo_createTodo` auf mit:
   `{ "description": "dev assigned", "categoryId": "<id aus GIVEN Schritt 2>", "assignee": "DevAda", "id": "todo-dev-ada" }`
2. Rufe `dev_todo_getAllTodos` mit `{ "categoryId": "<id aus GIVEN Schritt 2>", "id": "dev-assign-list-1" }` auf.

Erwartung:
Schritt 1 antwortet mit Status 200; `todo.assignee` ist `"DevAda"`.
Schritt 2 listet das Todo mit `assignee: "DevAda"`.
