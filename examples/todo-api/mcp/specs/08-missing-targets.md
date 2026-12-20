# 08 Fehlende Kategorie und fehlendes Todo

Ausführung: GIVEN über MCP `todomcp-dev`, WHEN/THEN über MCP `todomcp`.

Voraussetzung: Product- und Dev-API erreichbar.

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-08-reset" }`.

Schritte:

1. Lege ein Todo mit der Beschreibung "orphan" in der Kategorie "missing" an.
2. Schalte das Todo "no-such" um.
3. Schalte alle Todos der Kategorie "missing" um.
4. Entferne die erledigten Todos der Kategorie "missing".
5. Lies die Todos der Kategorie "missing".
6. Ändere die Beschreibung des Todos "no-such" auf "gone".
7. Lösche das Todo "no-such".

Erwartung:
Schritt 1 antwortet mit Status 400. Der Körper ist der Text `category missing does not exist.`
Schritt 2 antwortet mit Status 400. Der Körper ist der Text `todo with id no-such does not exist.`
Schritt 3 antwortet mit Status 400. Der Körper ist der Fehler `category missing does not exist.`
Schritt 4 antwortet mit Status 400. Der Körper ist der Fehler `category missing does not exist.`
Schritt 5 antwortet mit Status 400. Der Körper ist der Fehler `category missing does not exist.`
Schritt 6 antwortet mit Status 400. Der Körper ist der Fehler `todo with id no-such does not exist.`
Schritt 7 antwortet mit Status 200 und einem leeren Körper.
