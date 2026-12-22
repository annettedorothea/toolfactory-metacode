# Todo Web (Vanilla)

Vanilla + Vite client for the Metacode Todo demo. Handwritten UI; flows from `.mcode`. The UI renders query DTOs and fires commands; lookups read the store.

[`todo.ui`](todo.ui) maps commands onto generated Vanilla controls and paints lists from query DTOs. The app layout stays handwritten around that view. Shared primitive styles live in [`src/ui/uikit.css`](src/ui/uikit.css); the app adds [`src/styles.css`](src/styles.css) on top. [Preview](http://127.0.0.1:5183/preview.html) shows the generated view with the kit only, plus query JSON on the right. Filter or category clicks update `routeView` and keep the preview URL.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # API :3000 + Vanilla
# or only Vanilla:
npm run vanilla            # http://127.0.0.1:5183 → API :3000
```

Needs `npm run api` (or `start:all`). Ports and MCP mapping: [`examples/README.md`](../../README.md).
