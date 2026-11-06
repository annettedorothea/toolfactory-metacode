# 05 Beschreibung eines Todos ändern

Ausführung: über MCP.

Voraussetzung: das Todo "todo-a" liegt in der Kategorie "work" und ist nicht erledigt.

Schritte:

1. Ändere die Beschreibung mit updateTodo. Der Körper ist `{ "id": "todo-a", "description": "buy oat milk" }`.
2. Lies die Todos der Kategorie "work".

Erwartung:
Schritt 1 antwortet mit Status 200 und einem leeren Körper.
Schritt 2 antwortet mit Status 200.
Das Element mit id "todo-a" hat die description "buy oat milk" und done false.
