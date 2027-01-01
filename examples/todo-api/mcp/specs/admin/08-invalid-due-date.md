# 08 Ungültiges dueDate ablehnen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-08-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "spec-admin-08-cats" }` auf und notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Lege ein Todo an. Körper `{ "description": "invalid", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "xxx", "assignee": "admin" }`.
2. Lies die Todos der Default-Kategorie.
3. Lege ein Todo an. Körper `{ "description": "bad day", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "2026-02-31", "assignee": "admin" }`.
4. Lege ein Todo an. Körper `{ "description": "ok due", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "2026-01-02", "assignee": "alice" }`.
5. Aktualisiere das Todo aus Schritt 4 mit ungültigem dueDate `xxx` und description `ok due`.
6. Lies die Todos der Default-Kategorie.

Erwartung:
Schritt 1 schlägt fehl (HTTP 400). Text enthält `dueDate is invalid.`
Schritt 2: todoList ist leer.
Schritt 3 schlägt fehl (HTTP 400). Text enthält `dueDate is invalid.`
Schritt 4 gelingt. todo.assignee ist `alice`, description `ok due`, dueDate `2026-01-02`.
Schritt 5 schlägt fehl (HTTP 400). Text enthält `dueDate is invalid.`
Schritt 6: todoList enthält genau das Todo aus Schritt 4.
