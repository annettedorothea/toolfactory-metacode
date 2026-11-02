# toolfactory-metacode

DSL (`.mcode`) → generated TypeScript app flows, plus a Todo demo and a VS Code / Cursor extension.

| Path | Role |
| --- | --- |
| `language/` | Langium grammar, validator, CLI (`metacode generate`) |
| `extension/` | Language support + generate-on-validate |
| `examples/todo/` | Server Todo example |
| `examples/todo-vue/` | Vue/Pinia client example |

```sh
npm install
npm run build
npm test
```

## Extension (VSIX)

```sh
npm run package
# → extension/metacode-extension-0.0.1.vsix

cursor --install-extension extension/metacode-extension-0.0.1.vsix --force
```

Afterwards reload the Cursor window so the language server picks up the new build.
