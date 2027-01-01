# 01 Dev: Time travel — Todo mit festem `timestamp`

Ausführung: über MCP `todo-api-dev` (gleiche API-Welt wie `todo-api`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar (`GET http://127.0.0.1:3000/api` → `devExecute: true`).

Idee: `createTodo` setzt `createdDateTime` aus dem Call-`timestamp`. Über Dev MCP können wir diesen Pin setzen und so „gestern“ (oder jedes andere Datum) erzwingen.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "dev-01-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit einem Journal-`id` auf, z. B. `{ "id": "tt-cats-1" }`
   (leerer Body ohne Felder liefert `invalid JSON` — immer mindestens `id` mitschicken).
   Notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Rufe `dev_todo_createTodo` auf mit:
    ```json
    {
        "id": "todo-yesterday",
        "timestamp": "2026-11-11T09:30:00.000Z",
        "description": "created yesterday",
        "categoryId": "<id aus GIVEN Schritt 2>",
        "assignee": "admin",
        "credential": "todo-dev"
    }
    ```
2. Rufe `dev_todo_getAllTodos` auf mit:
   `{ "categoryId": "<id aus GIVEN Schritt 2>", "id": "tt-list-1" }`

Erwartung:
Schritt 1 antwortet mit Status 200; `todo.createdDateTime` ist `"2026-11-11T09:30:00.000Z"`.
Schritt 2 listet das Todo mit `id: "todo-yesterday"` und `createdDateTime: "2026-11-11T09:30:00.000Z"`.
