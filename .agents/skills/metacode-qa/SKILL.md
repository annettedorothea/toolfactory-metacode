---
name: metacode-qa
description: >-
    Guided Metacode monorepo QA loop: root build/tc/lint/prettier/tests, examples
    e2e + MCP verify, Extension Host demo (validator/generator), VSIX package.
    Use when the user asks for QA, qa flow, release check, smoke test, or to walk
    through metacode quality gates step by step.
disable-model-invocation: true
---

# Metacode QA

Guided checklist for this repo. Run steps in order. After each automated step,
report pass/fail with the command used. After each **manual** step, ask the user
to confirm before continuing.

Do not skip failed automated steps; stop and fix (or ask) before the next gate.

## Coverage map

| Gate                                                         | Root `npm run qa`         | Examples `npm run qa` | Manual   |
| ------------------------------------------------------------ | ------------------------- | --------------------- | -------- |
| Build (langium + generate todo-api + tsc + workspace builds) | yes                       | via `tc`/`verify`     | —        |
| Typecheck language / todo-api / todo-mcp / extension         | yes (`tc`)                | —                     | —        |
| Typecheck todo-vue (`vue-tsc`)                               | yes (`tc` → examples)     | yes                   | —        |
| ESLint (whole tree)                                          | yes                       | no (root only)        | —        |
| Prettier check                                               | yes                       | no (root only)        | —        |
| Language unit tests                                          | yes                       | —                     | —        |
| todo-api unit/HTTP tests                                     | yes (via examples `test`) | yes                   | —        |
| Vue Playwright e2e                                           | yes (via examples `test`) | yes                   | —        |
| MCP `verify`                                                 | no → use `qa:examples`    | yes                   | —        |
| Extension Host: validate-on-save / generate                  | —                         | —                     | yes      |
| Demo workspace + `npm start` smoke                           | —                         | —                     | yes      |
| `npm run package` VSIX                                       | —                         | —                     | optional |

Lint and Prettier are **root-only** (`eslint .`, `prettier --check .`). They cover
`language/`, `extension/`, and `examples/` sources (generated paths ignored).

## Progress board

Copy and update as you go:

```
QA Progress:
- [ ] 1 Root automated qa
- [ ] 2 Examples MCP verify (qa:examples)   # skip if user wants root-only
- [ ] 3 Extension Host + validator/generator
- [ ] 4 Examples workspace smoke (start + optional MCP tools)
- [ ] 5 VSIX package (optional)
```

---

## Step 1 — Root automated QA

From repo root (`toolfactory-metacode/`):

```sh
npm run qa
```

This runs: `build` → `tc` → `lint` → `format:check` → `test`
(`metacode-language` tests + examples API tests + Vue e2e).

If e2e fails for missing Chromium:

```sh
cd examples && npm run setup
```

then re-run root `npm run qa`.

Ask user: **Step 1 green?**

---

## Step 2 — Examples MCP verify

Still from repo root (or `cd examples`):

```sh
npm run qa:examples
```

Equals examples `tc` + `test` + `verify` (API up briefly, MCP script against it).

Needs a free port and built `todo-api`/`todo-mcp`. Failures here are MCP/path/build
issues, not the language package.

Ask user: **Step 2 green or skip?**

---

## Step 3 — Extension Host (validator + generator)

Manual. Agent cannot finish this alone; guide the user:

1. Open **this** monorepo in Cursor/VS Code.
2. Run **Extension: Development Host** / launch the Metacode extension (F5 or the
   extension launch config).
3. In the Host window, open a folder with `.mcode` (e.g. `examples/todo-api`) or use
   **Metacode: Create Todo demo workspace**.
4. Edit `todo.mcode` (introduce a small error → diagnostics; fix → clean).
5. Confirm generate-on-validate: `src/generated/**` updates after a valid save
   (Output channel Metacode if errors).

Ask user: **Validator + generator OK in Extension Host?**

---

## Step 4 — Examples workspace smoke

Manual product path (what the VSIX demo does):

1. Open **`examples/`** as its own workspace (so `.cursor/mcp.json` resolves).
2. If needed: `npm run setup`.
3. `npm start` → API + Vue; smoke the UI in the browser.
4. Optional: with API running, try an MCP tool from Cursor against `todo-mcp`.

Ask user: **Examples smoke OK?**

---

## Step 5 — VSIX (optional)

From repo root, when shipping the extension:

```sh
npm run package
```

Confirm a `.vsix` under `extension/` (or the path the package script prints).

Ask user: **Package done / skipped?**

---

## Done

Summarize which steps passed, failed, or were skipped. List follow-ups only for
failures.

## Commands cheat sheet

```sh
# Root
npm run qa
npm run qa:examples
npm run tc
npm run lint
npm run format:check
npm run test
npm run package

# examples/ as cwd
npm run setup
npm run qa
npm start
npm test
npm run verify
```
