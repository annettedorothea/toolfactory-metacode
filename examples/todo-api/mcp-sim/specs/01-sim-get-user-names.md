# 01 Sim: User-Namen (Gateway-Stub)

Ausführung: über MCP `todomcp-sim` (API mit `npm run api:sim`, Port 3002).

Voraussetzung: Sim-API erreichbar (`GET http://127.0.0.1:3002/api` → `simulation: true`). Live-Gateway liefert Ada/Grace/… — in Simulation kommt die Liste nur aus dem Stub.

Schritte:

1. Rufe `sim_todo_getUserNames` mit Stub auf:
   `{ "id": "sim-users-1", "names": ["SimAda", "SimGrace"] }`

Erwartung:
Schritt 1 antwortet mit Status 200.
Der Körper enthält `names: ["SimAda", "SimGrace"]` (nicht die Live-Namen).
