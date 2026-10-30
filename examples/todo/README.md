# Metacode Todo example

Self-contained demo: no paths into the Metacode monorepo.

1. Install the **Metacode** VS Code / Cursor extension.
2. Open this folder (or create it via **Metacode: Create Todo demo workspace**).
3. Open `todo.mcode` — after it validates, the language server writes `src/generated/`.
4. Handwritten logic lives in `src/todo/*Functions.ts`.
5. `npm install && npm test` runs the unit tests.

Generate is not a local CLI script here; the installed extension owns it.
