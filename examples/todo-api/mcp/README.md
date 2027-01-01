# Todo API — Product MCP

Catalog + specs for `todo-api` (stdio, public reads, kein Login) and
`todo-api-oauth` (HTTP `:3070`, Login für Writes). Product API `:3000`.

```sh
# from examples/
npm run api
npm run start:all    # includes IdP :3060 and oauth host :3070
# MCP: .cursor/mcp.json → todo-api/mcp/src/…/module.json (stdio)
#      todo-api-oauth → http://127.0.0.1:3070/mcp
```

Specs: `specs/public/`, `specs/alice/`, `specs/admin/`. Jede Spec: GIVEN über
`todo-api-dev` (`dev_todo_reset` + Seed). Public WHEN/THEN über `todo-api`.
Alice/Admin WHEN/THEN über `todo-api-oauth` nach Login. Ports / mapping:
[`examples/README.md`](../../README.md).
