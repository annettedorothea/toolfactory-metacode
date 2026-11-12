# toolfactory-metacode

DSL (`.mcode`) → generated TypeScript app flows, plus a Todo demo and a VS Code / Cursor extension.

Cheatsheet (layers, pin/set/gateway, command vs query, API vs Vue): [`examples/cheatsheet.md`](examples/cheatsheet.md) — also via **Metacode: Open Cheatsheet** in the extension.

| Path         | Role                                                  |
| ------------ | ----------------------------------------------------- |
| `language/`  | Langium grammar, validator, CLI (`metacode generate`) |
| `extension/` | Language support + generate-on-validate               |
| `examples/`  | Demo mini-monorepo + cheatsheet (ships in the VSIX)   |

```sh
npm install
npm run build
npm test          # language only
npm run qa        # local generate + format/lint/tc/test (language, extension, examples)
```

`npm run generate` rebuilds the language CLI and regenerates all demo `.mcode`
trees via `language/bin/metacode.js` (not the pinned examples npm package).

Demo after copy / in `examples/` (published/extension workflow — uses installed
`@toolfactory.dev/metacode`):

```sh
cd examples
npm run setup
npm run api       # and/or: npm run vue / npm run vue:dev / npm run vanilla …
npm test
```

## Extension (VSIX)

```sh
npm run package
# → extension/metacode-extension-0.0.1.vsix

cursor --install-extension extension/metacode-extension-0.0.1.vsix --force
```

Afterwards reload the Cursor window so the language server picks up the new build.
