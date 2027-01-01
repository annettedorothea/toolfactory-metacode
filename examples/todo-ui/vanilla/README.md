# Todo Web (Vanilla)

Vanilla + Vite client for the Metacode Todo demo. Handwritten UI; flows from `.mcode`. The UI renders query DTOs and fires commands; lookups read the store.

[`categories.ui`](categories.ui), [`commons.ui`](commons.ui), and [`todos.ui`](todos.ui) declare reads in `state { }` and map commands onto Vanilla controls. Paint lists come from those query DTOs. Control names are unique across those files. Preview renders one catalog at a time. The machine-readable catalog is [`../mcp/ui/todo.ui-catalog.json`](../mcp/ui/todo.ui-catalog.json). Generate writes it only when local `metacode.config.json` sets `uiCatalog`; copy [`metacode.config.example.json`](metacode.config.example.json) first. The app calls the same files in [`src/ui/controls/`](src/ui/controls/) and [`src/ui/forms/`](src/ui/forms/) and builds only the surrounding layout. Primitive widgets live in [`src/ui/widgets/`](src/ui/widgets/); each `.ui` control has a hand-editable file for label, class, and placeholder. Look and layout live in [`src/styles.css`](src/styles.css). [Preview](http://127.0.0.1:5183/preview.html) is a small IDE: catalog tabs on top, the selected catalog on the left, query DTOs and the command journal on the right. Click a journal row to show its bag. Filter or category clicks update `routeView` and keep the preview URL.

Prefer starting from the `examples/` workspace root:

```sh
npm run setup
npm run start:all          # API :3000 + Vanilla
# or only Vanilla:
npm run vanilla            # http://127.0.0.1:5183 → API :3000
```

Needs `npm run api` (or `start:all`). Ports and MCP mapping: [`examples/README.md`](../../README.md).
