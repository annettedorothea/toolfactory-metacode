# 03 Toggle-all und Clear-done nur eigene Todos

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-03-reset" }`.
2. Lege Kategorie `mix` an. Notiere die `categoryId`.
3. Lege Todos an: `alice open` und `alice done` für alice, `bob open` und `bob done` für bob, alle in `mix`.
4. Schalte `alice done` und `bob done` per Dev um.
5. Rufe `reloadApp` auf. `loginAs` alice. `selectCategory` auf `mix`.

Schritte:

1. Rufe `toggleAll` auf. Lies `getTodoView`.
2. Rufe `toggleAll` erneut auf. Lies `getTodoView`.
3. Rufe `clearDone` auf. Lies `getTodoView`.

Erwartung:
Nach Schritt 1 sind beide Alice-Todos done true. Bob-Todos unverändert. `allDone` ist true.
Nach Schritt 2 sind beide Alice-Todos done false. Bob-Todos unverändert.
Nach Schritt 3 bleiben alle vier Todos, weil kein Alice-Todo done ist. `bob done` bleibt.
