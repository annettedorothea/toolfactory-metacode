# Todo API — Product MCP

Catalog + specs for `todomcp` (stdio, public reads, kein Login) and
`todomcp-oauth` (HTTP `:3070`, Login für Writes). Product API `:3000`.

```sh
# from examples/
npm run api
npm run start:all    # includes IdP :3060 and oauth host :3070
# MCP: .cursor/mcp.json → todo-api/mcp/src/…/module.json (stdio)
#      todomcp-oauth → http://127.0.0.1:3070/mcp
```

Specs: `specs/public/`, `specs/alice/`, `specs/admin/`. Jede Spec: GIVEN über
`todomcp-dev` (`dev_todo_reset` + Seed). Public WHEN/THEN über `todomcp`.
Alice/Admin WHEN/THEN über `todomcp-oauth` nach Login. Ports / mapping:
[`examples/README.md`](../../README.md).
