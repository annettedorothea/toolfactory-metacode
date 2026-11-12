# 02 Todo anlegen und nach dueDate sortiert lesen

Ausführung: über MCP.

Voraussetzung: die Kategorie "work" existiert mit categoryId "cat-work". Die Kategorie "defaultCategory" existiert auf einem frischen Server (feste categoryId).

Schritte:

1. Lege ein Todo an. Der Query-Parameter uuid ist "todo-a". Der Körper ist `{ "description": "buy milk", "categoryId": "cat-work", "dueDate": "2026-01-02" }`.
2. Lege ein zweites Todo an. Der Query-Parameter uuid ist "todo-b". Der Körper ist `{ "description": "buy bread", "categoryId": "cat-work", "dueDate": "2026-01-01" }`.
3. Lies die Todos der Kategorie "cat-work".
4. Lege in der Default-Kategorie ein Todo mit der Beschreibung "inbox" und dem Query-Parameter uuid "def-1" an.
5. Lies die Todos der Default-Kategorie.

Erwartung:
Schritt 1 und Schritt 2 antworten mit Status 200.
Der Körper von Schritt 1 enthält todo mit id "todo-a", description "buy milk", done false, dueDate "2026-01-02" und categoryId "cat-work".
Der Körper von Schritt 2 enthält todo mit id "todo-b", description "buy bread", done false, dueDate "2026-01-01" und categoryId "cat-work".
Schritt 3 antwortet mit Status 200.
todoList enthält genau zwei Elemente, sortiert nach dueDate aufsteigend.
Das erste Element hat id "todo-b", description "buy bread", done false und dueDate "2026-01-01".
Das zweite Element hat id "todo-a", description "buy milk", done false und dueDate "2026-01-02".
Schritt 4 antwortet mit Status 200.
Der Körper enthält todo mit id "def-1", description "inbox", done false.
Schritt 5 antwortet mit Status 200.
todoList enthält ein Element mit id "def-1", description "inbox" und done false.
