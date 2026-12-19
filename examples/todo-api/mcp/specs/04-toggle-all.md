# 04 Alle Todos einer Kategorie umschalten

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-04-reset" }`.

Schritte:

1. Lege die Kategorie "mix" an, indem createCategory mit dem Körper `{ "name": "mix" }` und uuid "cat-mix" aufgerufen wird (Auth: Product-MCP liefert demo-api-key über resolveCredential).
2. Lege ein Todo mit createTodo an. Der Query-Parameter uuid ist "m1". Der Körper ist `{ "description": "open", "categoryId": "cat-mix", "dueDate": "2026-02-01" }`.
3. Lege ein zweites Todo an. uuid "m2", Körper `{ "description": "done", "categoryId": "cat-mix", "dueDate": "2026-02-02" }`.
4. Schalte Todo "m2" um.
5. Schalte alle Todos der Kategorie "cat-mix" um.
6. Lies die Todos der Kategorie "cat-mix".
7. Schalte alle Todos der Kategorie "cat-mix" erneut um.
8. Lies die Todos der Kategorie "cat-mix".

Erwartung:
Nach Schritt 5 sind beide Todos done true (Sortierung nach dueDate: m1, m2).
Nach Schritt 7 sind beide Todos done false.
