# 04 Todos on behalf anlegen

Ausführung: GIVEN über MCP `todo-api-dev`, WHEN/THEN über MCP `todo-api-oauth` (HTTP oauth). Block: admin.

Voraussetzung: Authentifizierung als admin (role=admin).

GIVEN:

1. Rufe `dev_todo_reset` auf mit `{ "id": "spec-admin-04-reset" }`.
2. Rufe `dev_todo_createCategory` auf mit `{ "id": "cat-work", "name": "work", "credential": "todo-dev" }`.

Schritte:

1. Lies die User-Namen mit getUserNames.
2. Lege ein Todo für alice an. Körper `{ "description": "alice item", "categoryId": "cat-work", "assignee": "alice" }`.
3. Lege ein Todo für bob an. Körper `{ "description": "bob item", "categoryId": "cat-work", "assignee": "bob" }`.
4. Lege ein Todo ohne assignee an. Körper `{ "description": "no assignee", "categoryId": "cat-work" }`.
5. Lege ein Todo mit unbekanntem assignee an. Körper `{ "description": "ghost", "categoryId": "cat-work", "assignee": "not-a-user" }`.
6. Lies die Todos der Kategorie `cat-work`.

Erwartung:
Schritt 1: names enthält alice, bob, admin.
Schritt 2 gelingt. todo.assignee ist `alice`.
Schritt 3 gelingt. todo.assignee ist `bob`.
Schritt 4 schlägt fehl (HTTP 400). Text enthält `assignee is required.`
Schritt 5 schlägt fehl (HTTP 400). Text enthält `assignee not-a-user is not an IdP user.`
Schritt 6: todoList enthält genau die Todos aus Schritt 2 und 3.
