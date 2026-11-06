# 06 Erledigte Todos einer Kategorie entfernen

Ausführung: über MCP.

Voraussetzung: in der Kategorie "work" ist das Todo "todo-a" offen und das Todo "todo-b" erledigt.

Vorbereitung:
Schalte das Todo "todo-b" mit toggleTodo und dem Query-Parameter id "todo-b" um. Nach den vorherigen Specs ist "todo-b" noch offen.
Dieser Aufruf stellt die Voraussetzung her. Er ist kein Schritt.

Schritte:

1. Entferne die erledigten Todos mit clearDone und dem Query-Parameter categoryId "work".
2. Lies die Todos der Kategorie "work".

Erwartung:
Schritt 1 antwortet mit Status 200 und einem leeren Körper.
Schritt 2 antwortet mit Status 200.
todoList enthält genau das Element mit id "todo-a", description "buy oat milk" und done false.
Das Element mit id "todo-b" fehlt.
