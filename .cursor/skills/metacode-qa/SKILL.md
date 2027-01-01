---
name: metacode-qa
description: >-
    Quality gates for toolfactory-metacode without a release: mcp-runtime pin,
    root qa, Preview DSL checks, and examples specs via run-specs. Use when the
    user asks for QA, quality gates, a QA loop, or release steps 0–3, and when
    metacode-release starts. Quick releases use metacode-quick-release.
---

# toolfactory-metacode QA

Quality gates for this repo. No version bump, publish, tag, or GitHub Release.

Release starts with this skill, then continues in `metacode-release`.
Quick release uses `metacode-quick-release` (qa yes; full Preview and specs
only when that skill’s pre-check requires them).
If the user only wants the checks, stop after step 3.

Run steps in order. Do not skip a failed gate. Stop and fix (or ask) before the
next step.

Demos live in `examples/` and pin published `@toolfactory.dev/metacode`. Root
`qa` still generates with the **local** `language/bin/metacode.js`.

## Who runs commands

**Standalone QA:** you may run the automated gates (pin check, `npm run qa`).
The user starts Preview and `start:all`. Specs follow `run-specs`.

**Inside a release:** follow `metacode-release` for who runs commands. The user
runs `qa` and the other release shell steps; wait for **weiter**.

Do not claim Preview or specs passed without the user’s **weiter** / **ok**.

## Coverage map

| Gate | Command | Manual |
| --- | --- | --- |
| mcp-runtime pin vs npm latest | `npm view` + install if newer | ask |
| Root QA (local generate + all gates) | `npm run qa` | — |
| Preview: DSL validator/generator (`.mcode`, `.api`, `.ui`) | — | yes |
| Examples MCP smoke (stdio, 2 servers) | inside `qa` → `smoke:mcp` | — |
| Examples specs via MCP: run-specs | `examples/.cursor/skills/run-specs/SKILL.md` | yes |

Root `qa` builds the local language, regenerates demo `.mcode` / `.api` / `.ui` trees,
then format/lint/tc/test for language, extension, and examples (incl.
orders-stream and `smoke:mcp` for **todo-api** + **todo-api-dev**).

## Progress board

```
QA Progress:
- [ ] 0 mcp-runtime pin (update if newer on npm)
- [ ] 1 Root automated (qa)
- [ ] 2 Preview: DSL validator/generator (.mcode + .api + .ui)
- [ ] 3 Examples specs (run-specs: public → alice → admin → API Dev → UI public → UI alice → UI admin)
```

---

## Step 0 — mcp-runtime pin

Before QA/smoke: pin `@toolfactory.dev/mcp-runtime` in `examples/` to the
latest published version if the pin is behind. Only place to bump is
`examples/package.json` (lockfile follows). MCP `mcp.json` paths stay as-is.

Cwd: repo root.

```sh
PINNED=$(node -p "require('./examples/package.json').dependencies['@toolfactory.dev/mcp-runtime']")
LATEST=$(npm view @toolfactory.dev/mcp-runtime version)
echo "pinned=$PINNED latest=$LATEST"
if [ "$PINNED" != "$LATEST" ]; then
  npm install "@toolfactory.dev/mcp-runtime@$LATEST" --save-exact --prefix examples
fi
```

Expect `pinned=… latest=…` equal, or an install that updates
`examples/package.json` + `examples/package-lock.json`. If `npm view` fails,
fix that before continuing.

Standalone: run this yourself. Release: hand the block, wait for **weiter**.

---

## Step 1 — Root automated gate

Cwd: repo root (`toolfactory-metacode/`).

```sh
npm run qa
```

`qa` runs `build:lang` → `generate` (local CLI over all demos) → root
`format:check`/`lint`/`tc`/`test` → examples `format:check`/`lint`/`tc`/`test`
(examples `test` includes API unit tests, orders-stream, and `smoke:mcp`).
Skip `generate` only when the user explicitly allows it.

Standalone: run this yourself. Release: hand the block, wait for **weiter**.

---

## Step 2 — Preview: DSL validator/generator

Manual. Do not claim this passed without **weiter**.

1. From the repo root: `npm run preview:extension`. That starts Cursor with
   `extension/` as the development path and opens `examples/` as the workspace
   (so `.cursor/mcp.json` resolves). After a local language/extension rebuild,
   the user reloads the Preview window.
2. Manual DSL checks in the Preview editor:
    - Open `todo-api/app/todo.mcode` and `todo-api/app/todo.api` (and optionally
      FE `commons.mcode` / `categories.mcode` / `todos.mcode` / `commons.ui` / `categories.ui` / `todos.ui`).
    - **Validator:** introduce a small error → diagnostics; fix → clean.
    - **Generator:** save a valid change → `src/generated/**` updates (and
      OpenAPI YAML and HTTP client when saving `.api` if local `metacode.config.json` sets those paths; copy from `metacode.config.example.json` first). Saving `.ui` updates `src/ui/generated/**`. Output channel **Metacode** if errors.
3. Optional manual demo sweep (separate terminal, repo root):

```sh
npm run start:all
```

Stop. **weiter** or what failed.

---

## Step 3 — Examples specs (run-specs)

Follow `examples/.cursor/skills/run-specs/SKILL.md`.

**Voraussetzung:** User starts the demo stack (repo root):

```sh
npm run start:all
```

MCP `todo-api`, `todo-api-oauth`, `todo-api-dev` and `todo-ui` must be active. Specs only via
MCP, never curl/HTTP fallback. Missing MCP/API/IdP/OAuth-Host/UI → ask the user to
start, do not work around it.

Stop. **ok** / **weiter** when the full audit is acceptable, or paste what failed.

---

## Done

Summarize which of steps 0–3 passed, failed, or were skipped. If this run is a
release, return to `metacode-release` at step 4. Otherwise stop: no bump,
publish, package, commit, or tag.
