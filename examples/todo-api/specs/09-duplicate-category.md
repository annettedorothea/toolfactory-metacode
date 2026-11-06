# 09 Kategorie ein zweites Mal anlegen

Ausführung: über MCP.

Voraussetzung: die Kategorie "work" existiert bereits.

Schritte:

1. Lege die Kategorie "work" erneut an.

Erwartung:
Der Aufruf antwortet mit Status 409.
Der Körper enthält den Text `category work already exists`.
