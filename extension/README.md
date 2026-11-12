# Toolfactory Metacode

Language support for `.mcode`: validation, generate-on-validate, and a Todo demo workspace.

## Commands

- **Metacode: Create Todo demo workspace** — copies the bundled `examples/` mini-monorepo
- **Metacode: Open Cheatsheet** — language / architecture overview
- **Metacode: Generate** — run generation for the open `.mcode` tree

Open a `.mcode` file; after it validates, the language server writes generated TypeScript.

## Demo workspace

After creating (or opening) the demo folder:

```sh
cd examples   # or the folder you chose for Create demo workspace
npm run setup
npm run start:all
```

`start:all` brings up Product/Dev/Sim APIs and Vue/Vanilla (normal/dev/sim). Details and ports: `examples/README.md`.
