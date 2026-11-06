# 02 Todo anlegen und in Erstellungsreihenfolge lesen

Ausführung: über MCP.

Voraussetzung: die Kategorie "work" existiert. Die Kategorie "defaultCategory" existiert auf einem frischen Server.

Schritte:

1. Lege ein Todo an. Der Query-Parameter uuid ist "todo-a". Der Körper ist `{ "description": "buy milk", "categoryId": "work" }`.
2. Lege ein zweites Todo an. Der Query-Parameter uuid ist "todo-b". Der Körper ist `{ "description": "buy bread", "categoryId": "work" }`.
3. Lies die Todos der Kategorie "work".
4. Lege in der Kategorie "defaultCategory" ein Todo mit der Beschreibung "inbox" und dem Query-Parameter uuid "def-1" an.
5. Lies die Todos der Kategorie "defaultCategory".

Erwartung:
Schritt 1 und Schritt 2 antworten mit Status 200.
Der Körper von Schritt 1 enthält todo mit id "todo-a", description "buy milk", done false und categoryId "work".
Der Körper von Schritt 2 enthält todo mit id "todo-b", description "buy bread", done false und categoryId "work".
Schritt 3 antwortet mit Status 200.
todoList enthält genau zwei Elemente, in dieser Reihenfolge.
Das erste Element hat id "todo-a", description "buy milk" und done false.
Das zweite Element hat id "todo-b", description "buy bread" und done false.
Schritt 4 antwortet mit Status 200.
Der Körper enthält todo mit id "def-1", description "inbox", done false und categoryId "defaultCategory".
Schritt 5 antwortet mit Status 200.
todoList enthält ein Element mit id "def-1", description "inbox" und done false.
