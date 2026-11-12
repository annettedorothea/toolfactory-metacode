# 06 Erledigte Todos löschen

Ausführung: über MCP.

Voraussetzung: in "cat-work" existiert todo-a (open) und todo-b (wird auf done gesetzt).

Schritte:

1. Schalte Todo "todo-b" um (done).
2. Rufe clearDone mit categoryId "cat-work" auf.
3. Lies die Todos der Kategorie "cat-work".

Erwartung:
Schritt 2 antwortet mit Status 200 und leerem Körper.
Schritt 3 enthält nur noch todo-a.
