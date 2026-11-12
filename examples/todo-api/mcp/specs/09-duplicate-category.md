# 09 Kategorie ein zweites Mal anlegen

Ausführung: über MCP.

Voraussetzung: die Kategorie mit dem Namen "work" existiert bereits.

Schritte:

1. Lege die Kategorie "work" erneut an (`{ "name": "work" }`).

Erwartung:
Der Aufruf antwortet mit Status 409.
Der Körper enthält den Fehler `category name work already exists`.
