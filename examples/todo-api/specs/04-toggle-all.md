# 04 Alle Todos einer Kategorie umschalten

Ausführung: über MCP.

Voraussetzung: die Kategorie "mix" enthält das offene Todo "m1" mit der Beschreibung "open" und das erledigte Todo "m2" mit der Beschreibung "done".

Vorbereitung:

1. Lege die Kategorie "mix" an, indem createCategory mit dem Körper `{ "categoryId": "mix" }` aufgerufen wird.
2. Lege ein Todo mit createTodo an. Der Query-Parameter uuid ist "m1". Der Körper ist `{ "description": "open", "categoryId": "mix" }`.
3. Lege ein Todo mit createTodo an. Der Query-Parameter uuid ist "m2". Der Körper ist `{ "description": "done", "categoryId": "mix" }`.
4. Schalte das Todo "m2" mit toggleTodo und dem Query-Parameter id "m2" um.
   Diese Aufrufe stellen die Voraussetzung her. Sie sind keine Schritte.

Schritte:

1. Schalte alle Todos der Kategorie "mix" mit toggleAll und dem Query-Parameter categoryId "mix" um.
2. Lies die Todos der Kategorie "mix".
3. Schalte alle Todos der Kategorie "mix" erneut um.
4. Lies die Todos der Kategorie "mix".

Erwartung:
Schritt 1 und Schritt 3 antworten mit Status 200 und einem leeren Körper.
Nach Schritt 2 sind beide Elemente erledigt. done ist true für "m1" und für "m2". Die Reihenfolge bleibt "m1", dann "m2".
Nach Schritt 4 sind beide Elemente offen. done ist false für "m1" und für "m2".
