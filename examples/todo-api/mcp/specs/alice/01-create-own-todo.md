# 01 Eigenes Todo anlegen und sortiert lesen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: alice.

Voraussetzung: IdP, API und todo-api-oauth-Host laufen. Authentifizierung als alice (role=user).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-alice-01-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lege ein Todo an mit createTodo. Körper `{ "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02" }` ohne assignee.
2. Lege ein zweites Todo an. Körper `{ "description": "buy bread", "categoryId": "cat-work", "dueDate": "2026-01-01" }`.
3. Lies die Todos der Kategorie `cat-work`.
4. Lies die Kategorien mit getAllCategories, nimm die `categoryId` von `defaultCategory` und lege dort ein Todo mit der Beschreibung `inbox` an.
5. Lies die Todos der Default-Kategorie.

Erwartung:
Schritt 1 und 2 gelingen. todo.assignee ist `alice`. todo.done ist false. dueDate und categoryId stimmen.
Schritt 3: todoList hat genau zwei Elemente, sortiert nach dueDate aufsteigend (`buy bread`, dann `buy milk`), beide assignee `alice`.
Schritt 4 gelingt. todo.assignee ist `alice`, description `inbox`.
Schritt 5: todoList enthält genau das inbox-Todo.
