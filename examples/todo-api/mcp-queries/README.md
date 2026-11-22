# Todo API — Queries MCP

Product catalog generated from the `todo` queries (`productMcpCatalog` in `todo-api/app/metacode.config.json`) for `todomcp-queries`. Every tool is read-only and calls `POST /execute/todo/<query>` on the product API `:3000`.

```sh
# from examples/
npm run api
```

Specs: `specs/`. Ports / mapping: [`examples/README.md`](../../README.md).
