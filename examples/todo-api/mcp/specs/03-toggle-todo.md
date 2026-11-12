# 03 Todo umschalten

Ausführung: über MCP.

Voraussetzung: in der Kategorie "cat-work" existiert Todo "todo-a" (description "buy milk", done false).

Schritte:

1. Schalte das Todo "todo-a" um.
2. Lies die Todos der Kategorie "cat-work".
3. Schalte das Todo "todo-a" erneut um.
4. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200. todo.done ist true.
Schritt 2 zeigt todo-a mit done true.
Schritt 3 antwortet mit Status 200. todo.done ist false.
Schritt 4 zeigt todo-a mit done false.
