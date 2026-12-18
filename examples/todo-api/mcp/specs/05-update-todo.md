# 05 Todo aktualisieren

Ausführung: über MCP.

Voraussetzung: in der Kategorie "cat-work" existiert Todo "todo-a".

Schritte:

1. Aktualisiere Todo "todo-a" mit dem Körper `{ "todoId": "todo-a", "description": "buy oat milk", "dueDate": "2026-01-02" }`.
2. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 1 antwortet mit Status 200 und leerem Körper.
Schritt 2 zeigt todo-a mit description "buy oat milk" und dueDate "2026-01-02".
