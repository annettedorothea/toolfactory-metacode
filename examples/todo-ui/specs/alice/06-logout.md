# 06 Logout

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-06-reset" }`.
2. Rufe `reloadApp` auf. `loginAs` alice.
3. Lies `getShellView` und prüfe, dass `loggedIn` true ist.

Schritte:

1. Rufe `logout` auf.
2. Lies `getShellView`.

Erwartung:
Schritt 1 gelingt.
Schritt 2: `loggedIn` ist false.
