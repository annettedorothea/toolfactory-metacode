# 01 Web Sim: reloadTodos mit Stub-Liste

Halbautomatisch — **Vue und Vanilla** jeweils einmal. Zeigt Simulation: die Todo-Liste
kommt **nicht** vom echten BE, sondern aus dem Gateway-Stub `todosResult`.

| Client  | MCP                   | FE starten            | URL                   |
| ------- | --------------------- | --------------------- | --------------------- |
| Vue     | `todomcp-vue-sim`     | `npm run vue:sim`     | http://127.0.0.1:5175 |
| Vanilla | `todomcp-vanilla-sim` | `npm run vanilla:sim` | http://127.0.0.1:5185 |

Gemeinsam: Simulation (Gateway-Stubs, kein API-Server nötig). Stack-Default:
`npm run start:all`. Badge **dev** + **simulation**. Tab offen halten.

## Ablauf (pro Client)

1. FE + API laufen; Agent nennt die URL → User öffnet Tab → **weiter**.
2. Agent ruft `sim_todos_reloadTodos` auf mit Stub von **4 Todos** (BE wird nicht getroffen):
    ```json
    {
        "id": "web-sim-reload-1",
        "categoryId": "00000000-0000-4000-8000-000000000001",
        "categoryName": "defaultCategory",
        "filter": "all",
        "todosResult": {
            "found": true,
            "todoList": [
                {
                    "id": "sim-1",
                    "description": "stub alpha",
                    "done": false,
                    "createdDateTime": "2026-11-10T08:00:00.000Z",
                    "dueStatus": "none"
                },
                {
                    "id": "sim-2",
                    "description": "stub beta",
                    "done": true,
                    "createdDateTime": "2026-11-09T08:00:00.000Z",
                    "dueStatus": "none"
                },
                {
                    "id": "sim-3",
                    "description": "stub gamma",
                    "done": false,
                    "createdDateTime": "2026-11-08T08:00:00.000Z",
                    "assignee": "Ada",
                    "dueStatus": "none"
                },
                {
                    "id": "sim-4",
                    "description": "stub delta",
                    "done": false,
                    "createdDateTime": "2026-11-07T08:00:00.000Z",
                    "dueDate": "2026-11-20",
                    "dueStatus": "upcoming"
                }
            ]
        }
    }
    ```
3. **Sichtprüfung**: die Liste zeigt genau diese 4 Einträge (alpha/beta/gamma/delta),
   nicht die echten API-Todos.
4. Audit → nächster Client.

## Erwartung

- MCP-Call ohne Fehler.
- UI listet die 4 Stub-Todos; Simulation ist am Inhalt erkennbar (unabhängig vom BE).
