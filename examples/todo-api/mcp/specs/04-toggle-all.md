# 04 Alle Todos einer Kategorie umschalten

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-04-reset" }`.

Schritte:

1. Lege die Kategorie "mix" an, indem createCategory mit dem Körper `{ "name": "mix" }` aufgerufen wird (Auth: Product-MCP liefert demo-api-key über resolveCredential).
2. Lege ein Todo mit createTodo an. Der Körper ist `{ "description": "open", "categoryId": <categoryId aus Schritt 1>, "dueDate": "2026-02-01" }`.
3. Lege ein zweites Todo an. Der Körper ist `{ "description": "done", "categoryId": <categoryId aus Schritt 1>, "dueDate": "2026-02-02" }`.
4. Schalte das Todo aus Schritt 3 um.
5. Schalte alle Todos der Kategorie aus Schritt 1 um.
6. Lies die Todos der Kategorie aus Schritt 1.
7. Schalte alle Todos der Kategorie aus Schritt 1 erneut um.
8. Lies die Todos der Kategorie aus Schritt 1.

Erwartung:
Nach Schritt 5 sind beide Todos done true (Sortierung nach dueDate: open, dann done).
Nach Schritt 7 sind beide Todos done false.
