# 05 Dev: Ungültiges dueDate ablehnen

Ausführung: über MCP `todo-api-dev` (gleiche API-Welt wie `todo-api`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar (`GET http://127.0.0.1:3000/api` → `devExecute: true`).

Idee: `createTodo` und `updateTodo` lehnen ein `dueDate` ab, das kein Kalendertag und kein ISO-Zeitstempel ist.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "dev-05-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "dev-05-cats" }` auf und notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Rufe `dev_todo_createTodo` auf mit:
    ```json
    {
        "id": "todo-bad-due",
        "description": "invalid",
        "categoryId": "<id aus GIVEN Schritt 2>",
        "dueDate": "xxx",
        "assignee": "admin",
        "credential": "todo-dev"
    }
    ```
2. Rufe `dev_todo_getAllTodos` auf mit `{ "categoryId": "<id aus GIVEN Schritt 2>", "id": "dev-05-list-1" }`.
3. Rufe `dev_todo_createTodo` auf mit:
    ```json
    {
        "id": "todo-ok-due",
        "description": "ok due",
        "categoryId": "<id aus GIVEN Schritt 2>",
        "dueDate": "2026-01-02",
        "assignee": "admin",
        "credential": "todo-dev"
    }
    ```
4. Rufe `dev_todo_updateTodo` auf mit:
    ```json
    {
        "id": "todo-bad-update",
        "todoId": "todo-ok-due",
        "description": "ok due",
        "dueDate": "xxx",
        "credential": "todo-dev"
    }
    ```
5. Rufe `dev_todo_getAllTodos` auf mit `{ "categoryId": "<id aus GIVEN Schritt 2>", "id": "dev-05-list-2" }`.

Erwartung:
Schritt 1 antwortet mit Status 400. Der Körper ist der Text `dueDate is invalid.`
Schritt 2 antwortet mit Status 200. `todoList` ist leer.
Schritt 3 antwortet mit Status 200. `todo.id` ist `"todo-ok-due"` und `dueDate` ist `"2026-01-02"`.
Schritt 4 antwortet mit Status 400. Der Körper ist der Text `dueDate is invalid.`
Schritt 5 antwortet mit Status 200. `todoList` enthält genau `todo-ok-due` mit dueDate `"2026-01-02"`.
