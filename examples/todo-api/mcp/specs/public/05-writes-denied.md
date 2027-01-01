# 05 Schreiben ohne Login ablehnen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api` (stdio, kein Login). Block: public.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-public-05-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.
3. Rufe `dev_todo_createTodo` auf mit `{ "id": "todo-alice", "description": "alice item", "categoryId": "cat-work", "assignee": "alice", "credential": "todo-dev" }`.

Schritte:

1. Lege die Kategorie `locked` mit createCategory an (`{ "name": "locked" }`).
2. Benenne `cat-work` um mit updateCategory (`{ "categoryId": "cat-work", "name": "office" }`).
3. Lösche `cat-work` mit deleteCategory.
4. Lege ein Todo an mit createTodo (`{ "description": "no login", "categoryId": "cat-work" }`).
5. Schalte `todo-alice` mit toggleTodo um.
6. Schalte alle Todos von `cat-work` mit toggleAll um.
7. Ändere `todo-alice` mit updateTodo (`{ "todoId": "todo-alice", "description": "changed" }`).
8. Lösche `todo-alice` mit deleteTodo.
9. Rufe clearDone für `cat-work` auf.
10. Lies die Kategorien mit getAllCategories.
11. Lies die Todos der Kategorie `cat-work` mit getAllTodos.

Erwartung:
Schritte 1–9 schlagen fehl (kein Write ohne Login: Tool nicht verfügbar, Credential fehlt, oder HTTP 401).
Schritt 10 gelingt. Die Liste enthält `defaultCategory` und `work`, nicht `locked`. `cat-work` heißt weiter `work`.
Schritt 11 gelingt. `todoList` enthält genau `todo-alice` mit description `alice item`, done false und assignee `alice`.
