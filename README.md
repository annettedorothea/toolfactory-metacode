# toolfactory-metacode

DSL (`.mcode`) → generated TypeScript app flows, plus a Todo demo and a VS Code / Cursor extension.

Cheatsheet (layers, pin/set/gateway, command vs query, API vs Vue): [`docs/cheatsheet.md`](docs/cheatsheet.md).

| Path         | Role                                                   |
| ------------ | ------------------------------------------------------ |
| `language/`  | Langium grammar, validator, CLI (`metacode generate`)  |
| `extension/` | Language support + generate-on-validate                |
| `examples/`  | Demo mini-monorepo: `todo-api`, `todo-vue`, `todo-mcp` |
| `docs/`      | Compact language / architecture notes                  |

```sh
npm install
npm run build
npm test
```

Demo after copy / in `examples/`:

```sh
cd examples
npm run setup
npm start
npm test
```

## Extension (VSIX)

```sh
npm run package
# → extension/metacode-extension-0.0.1.vsix

cursor --install-extension extension/metacode-extension-0.0.1.vsix --force
```

Afterwards reload the Cursor window so the language server picks up the new build.
