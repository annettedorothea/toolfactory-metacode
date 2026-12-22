# 11 Ungültiges dueDate ablehnen

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-11-reset" }`.
2. Rufe `dev_todo_getAllCategories` mit `{ "id": "spec-11-cats" }` auf und notiere die `categoryId` der Default-Kategorie.

Schritte:

1. Lege ein Todo an. Der Körper ist `{ "description": "invalid", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "xxx" }`.
2. Lies die Todos der Default-Kategorie.
3. Lege ein Todo an. Der Körper ist `{ "description": "bad day", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "2026-02-31" }`.
4. Lege ein Todo an. Der Körper ist `{ "description": "ok due", "categoryId": "<id aus GIVEN Schritt 2>", "dueDate": "2026-01-02" }`.
5. Aktualisiere das Todo aus Schritt 4 mit `{ "todoId": "<id aus Schritt 4>", "description": "ok due", "dueDate": "xxx" }`.
6. Lies die Todos der Default-Kategorie.

Erwartung:
Schritt 1 antwortet mit Status 400. Der Körper ist der Text `dueDate is invalid.`
Schritt 2 antwortet mit Status 200. `todoList` ist leer.
Schritt 3 antwortet mit Status 400. Der Körper ist der Text `dueDate is invalid.`
Schritt 4 antwortet mit Status 200. Der Körper enthält todo mit description "ok due" und dueDate "2026-01-02".
Schritt 5 antwortet mit Status 400. Der Körper ist der Text `dueDate is invalid.`
Schritt 6 antwortet mit Status 200. `todoList` enthält genau das Todo aus Schritt 4 mit description "ok due" und dueDate "2026-01-02".
