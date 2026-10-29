# Canon Todo example

Self-contained demo: no paths into the Canon monorepo.

1. Install the **Canon** VS Code / Cursor extension.
2. Open this folder (or create it via **Canon: Create Todo demo workspace**).
3. Open `todo.canon` — after it validates, the language server writes `src/generated/`.
4. Handwritten logic lives in `src/todo/*Functions.ts`.
5. `npm install && npm test` runs the unit tests.

Generate is not a local CLI script here; the installed extension owns it.
