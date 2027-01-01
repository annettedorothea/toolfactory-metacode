# 04 Fremde Todos bleiben sichtbar, Controls fehlen

Ausführung: GIVEN über MCP `todo-api-dev` und `todo-ui`, WHEN/THEN über MCP `todo-ui`. Block: alice.

Voraussetzung: Login über die UI als alice.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "ui-alice-04-reset" }`.
2. Lege Kategorie `work` an. Notiere die `categoryId`.
3. Lege `bob item` für bob und `alice item` für alice in `work` an. Notiere beide Todo-`id`s.
4. Rufe `reloadApp` auf. `loginAs` alice. `selectCategory` auf `work`.

Schritte:

1. Lies `getTodoView`.
2. Versuche `toggleTodo` auf die bob-`id`.
3. Versuche `deleteTodo` auf die bob-`id`.
4. Lies `getTodoView`.

Erwartung:
Schritt 1: beide Todos sind sichtbar. `alice item` hat `canMutate` true, `bob item` hat `canMutate` false.
Schritte 2–3 schlagen fehl.
Schritt 4: `bob item` ist unverändert (description `bob item`, done false). `alice item` ist unverändert.
