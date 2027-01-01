# 01 Health lesen (public)

Ausführung: WHEN/THEN über MCP `healthmcp` (stdio, kein Login).

Voraussetzung: Product-API erreichbar (`npm run start` bzw. `npm run api`).

GIVEN:

1. Die API läuft. Kein Seed, keine Datenbank.

Schritte:

1. Lies Health mit getHealth.

Erwartung:
Schritt 1 gelingt ohne Login.
Die Antwort enthält `ok: true` und ein nicht-leeres `timestamp`.
