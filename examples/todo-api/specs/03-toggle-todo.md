# 03 Ein Todo umschalten

Ausführung: über MCP.

Voraussetzung: in der Kategorie "work" liegt das Todo "todo-a" mit description "buy milk" und done false.

Schritte:

1. Schalte das Todo "todo-a" mit toggleTodo und dem Query-Parameter id "todo-a" um.
2. Lies die Todos der Kategorie "work".
3. Schalte das Todo "todo-a" erneut um.
4. Lies die Todos der Kategorie "work".

Erwartung:
Schritt 1 und Schritt 3 antworten mit Status 200.
Der Körper von Schritt 1 enthält todo mit id "todo-a", description "buy milk" und done true.
Der Körper von Schritt 3 enthält todo mit id "todo-a", description "buy milk" und done false.
Nach Schritt 2 hat das Element mit id "todo-a" den Wert done true. Das Element mit id "todo-b" hat den Wert done false, sofern es noch offen war.
Nach Schritt 4 hat das Element mit id "todo-a" den Wert done false.
Die description bleibt "buy milk".
