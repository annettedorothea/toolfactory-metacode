# 01 Shell ohne Login

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-ui`. Block: public.

Voraussetzung: API, IdP und Todo UI laufen (`npm run start:all`). MCP `todo-ui` ist aktiv.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-public-01-reset" }`.
2. Rufe `reloadApp` auf `todo-ui` auf.

Schritte:

1. Lies die Shell mit `getShellView`.
2. Lies die Kategorien mit `getCategoryView`.

Erwartung:
Schritt 1: `loggedIn` ist false. `sessionLabel` ist leer oder fehlt nicht als Fehler.
Schritt 2: `canManageCategories` ist false. Die Liste enthält `defaultCategory`.
