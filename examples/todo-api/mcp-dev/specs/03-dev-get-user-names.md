# 03 Dev: User-Namen (optionaler Gateway-Stub)

Ausführung: über MCP `todo-api-dev` (gleiche API-Welt wie `todo-api`, Port 3000 — `npm run api`).

Voraussetzung: Dev-Execute API erreichbar (`GET http://127.0.0.1:3000/api` → `devExecute: true`). Ohne Stub liefert das Live-Gateway Ada/Grace/…; mit optionalem `names`-Stub kommt die Liste nur aus dem Stub.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "dev-03-reset" }`.

Schritte:

1. Rufe `dev_todo_getUserNames` mit Stub auf:
   `{ "id": "dev-users-1", "names": ["DevAda", "DevGrace"] }`

Erwartung:
Schritt 1 antwortet mit Status 200.
Der Körper enthält `names: ["DevAda", "DevGrace"]` (nicht die Live-Namen).
