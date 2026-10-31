# 09 Kategorie ein zweites Mal anlegen

Ausführung: über MCP.

Voraussetzung: die Kategorie "work" existiert bereits.

Schritte:
1. Lege die Kategorie "work" erneut an.

Erwartung:
Der Aufruf antwortet mit Status 500.
Der Körper enthält den Text `UNIQUE constraint failed: category.categoryid`.
