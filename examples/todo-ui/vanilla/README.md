# Todo Web (Vanilla)

Vanilla + Vite client for the Metacode Todo demo. Handwritten UI; flows from `.mcode`. The UI renders query DTOs and fires commands; lookups read the store.

[`todo.ui`](todo.ui) maps commands onto Vanilla controls and paints lists from query DTOs. Preview renders that generated view. The app calls the same files in [`src/ui/controls/`](src/ui/controls/) and [`src/ui/forms/`](src/ui/forms/) and builds only the surrounding layout. Primitive widgets live in [`src/ui/widgets/`](src/ui/widgets/); each `.ui` control has a hand-editable file for label, class, and placeholder. Look and layout live in [`src/styles.css`](src/styles.css). [Preview](http://127.0.0.1:5183/preview.html) shows the generated view with those styles, plus query JSON on the right. Filter or category clicks update `routeView` and keep the preview URL.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # API :3000 + Vanilla
# or only Vanilla:
npm run vanilla            # http://127.0.0.1:5183 → API :3000
```

Needs `npm run api` (or `start:all`). Ports and MCP mapping: [`examples/README.md`](../../README.md).
