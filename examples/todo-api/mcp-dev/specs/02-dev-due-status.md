# 02 Dev: Due status from call `timestamp`

Ausführung: über MCP `todo-api-dev` (gleiche API-Welt wie `todo-api`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar (`GET http://127.0.0.1:3000/api` → `devExecute: true`).

Idee: `getAllTodos` setzt `dueStatus` relativ zum Call-`timestamp` (nicht Browser-Zeit).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "dev-02-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "due-cats-1" }` auf.
   Notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Rufe `dev_todo_createTodo` auf mit:
    ```json
    {
        "id": "todo-due-mid",
        "timestamp": "2026-11-10T09:00:00.000Z",
        "description": "due mid November",
        "categoryId": "<id aus GIVEN Schritt 2>",
        "dueDate": "2026-11-15",
        "assignee": "admin",
        "credential": "todo-dev"
    }
    ```
2. Rufe `dev_todo_getAllTodos` auf mit:
    ```json
    {
        "categoryId": "<id aus GIVEN Schritt 2>",
        "id": "due-list-overdue",
        "timestamp": "2026-11-20T12:00:00.000Z"
    }
    ```
3. Rufe `dev_todo_getAllTodos` erneut auf mit:
    ```json
    {
        "categoryId": "<id aus GIVEN Schritt 2>",
        "id": "due-list-upcoming",
        "timestamp": "2026-11-01T12:00:00.000Z"
    }
    ```

Erwartung:
Schritt 2 listet `todo-due-mid` mit `dueStatus: "overdue"`.
Schritt 3 listet dasselbe Todo mit `dueStatus: "upcoming"`.
