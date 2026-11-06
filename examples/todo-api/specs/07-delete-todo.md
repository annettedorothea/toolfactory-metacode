# 07 Todo löschen

Ausführung: über MCP.

Voraussetzung: in der Kategorie "work" liegt genau das offene Todo "todo-a".

Schritte:

1. Lösche das Todo mit deleteTodo und dem Query-Parameter id "todo-a".
2. Lies die Todos der Kategorie "work".

Erwartung:
Schritt 1 antwortet mit Status 200 und einem leeren Körper.
Schritt 2 antwortet mit Status 200.
todoList ist ein leeres Array.
