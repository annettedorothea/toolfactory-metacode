---
name: metacode-release
description: >-
    Release toolfactory-metacode: quality gates, then version bump, npm publish
    of @toolfactory.dev/metacode, git tag, and a GitHub Release with the VSIX.
    Marketplace publish is a later step and stays off unless the user asks for
    it in this run. Use when the user asks for a release, to ship, tag, or
    publish a version, or for the old QA / release check / smoke gates.
disable-model-invocation: true
---

# toolfactory-metacode release

Release procedure for this repo. Quality gates first. Version, npm publish,
tag, and GitHub Release only after the user confirms each of those. Marketplace
publish is not part of a normal release.

Run steps in order. Do not skip a failed gate. Stop and fix (or ask) before the
next step.

If the user only wants the checks, stop after step 4 and do not bump, package,
commit, tag, or publish. A local VSIX without npm/GitHub still needs steps 5–6.

Demo package: mini-monorepo at `examples/` (`todo-api`, `todo-vue`, `todo-mcp`;
self-contained; no language `bin` required to `build`/`start`).

Repo: `annettedorothea/toolfactory-metacode`. One version for the monorepo
(root, language, extension, examples). Tag form `vX.Y.Z` matches that version
and the published `@toolfactory.dev/metacode` package. The GitHub Release asset
is the VSIX from `npm run package`. A normal release publishes **both** the npm
CLI/language package and the VSIX (same version).

## Who runs commands

The user runs the release shell commands (qa, bump, package, publish, tag,
push, `vsix:release`). They **commit in the IDE** (step 8a). You do not run
those for them.

Exception — **step 8 review only:** you may run readonly `git status` /
`git diff` / `git log` yourself to check for secrets and do a short change
review. You still never `git add`, `commit`, `tag`, `push`, or `gh`.

The version bump is a script the user runs (step 5); you do not edit
`package.json` files yourself.

For each user-run step:

1. Give **one** fenced `sh` block with every command for that step, copy-paste
   ready, cwd stated in one line above the block. No extra commands, no preview
   of later steps.
2. Stop. Ask them to run it and reply **weiter** or paste the error.
3. Wait.
    - **weiter** (also: continue, ok, green, passt): the step passed. Mark it
      and give the next step’s block.
    - An error paste: name the failure from that output, then one fenced block
      with the fix or the retry. Stop again. Do not continue the release until
      they say weiter.
4. Do not claim a step passed without that reply.

## Coverage map

| Gate                                        | Command                        | Manual |
| ------------------------------------------- | ------------------------------ | ------ |
| Root QA (build + tc + lint + format + test) | `npm run qa`                   | —      |
| Examples MCP verify                         | `npm run qa:examples`          | —      |
| Preview: DSL validator/generator (`.mcode`) | —                              | yes    |
| Examples MCP smoke: run-specs               | agent skill                    | yes    |
| Version bump + lockfile                     | `npm run bump` + install       | ask    |
| VSIX                                        | `npm run package`              | —      |
| npm publish `@toolfactory.dev/metacode`     | `npm run publish:metacode`     | ask    |
| Commit, tag `vX.Y.Z`, push, GitHub Release  | `git` / `npm run vsix:release` | ask    |
| VS Code Marketplace / Open VSX              | later                          | ask    |

Root `qa` already includes Vue Playwright e2e. Specs under `todo-api/specs/` are
manual agent checklists (step 4), not a CI runner.

## Progress board

Copy and update as you go. Show it with each step’s command block.

```
Release Progress:
- [ ] 1 Root automated (qa)
- [ ] 2 qa:examples (MCP verify)
- [ ] 3 Preview: DSL validator/generator (.mcode)
- [ ] 4 Examples MCP smoke (run-specs)
- [ ] 5 Version bump
- [ ] 6 VSIX
- [ ] 7 npm publish @toolfactory.dev/metacode
- [ ] 8 Commit, tag, push, GitHub Release
- [ ] 9 Marketplace (only if the user asked)
```

---

## Step 1 — Root automated gate

Cwd: repo root (`toolfactory-metacode/`).

```sh
npm run qa
```

`qa` runs `build` → `tc` → `lint` → `format:check` → `test` (language +
examples API tests + Vue e2e). If e2e fails for missing Chromium:

```sh
cd examples && npm run setup
```

then re-run root `npm run qa`. If the user wants a lighter gate after a recent
build, give `tc` + `lint` + `format:check` + `test` and say so.

Stop. **weiter** or the error.

---

## Step 2 — Examples MCP verify

Cwd: repo root.

```sh
npm run qa:examples
```

`qa:examples` runs examples MCP `verify` only. Root `qa` already ran examples
typecheck, API tests, and Vue e2e. Failures here are MCP/path/build issues,
not the language package. They may say skip.

Stop. **weiter** or the error.

---

## Step 3 — Preview: DSL validator/generator

Manual. Do not claim this passed without **weiter**.

1. From the repo root: `npm run preview:extension` (builds separately via
   `npm run build` / `npm run package` as needed). That starts Cursor with
   `extension/` as the development path and opens `examples/` as the workspace
   (so `.cursor/mcp.json` resolves).
2. Manual DSL checks in the Preview editor:
    - Open `todo-api/todo.mcode` (and optionally `todo-vue/todo-client.mcode`).
    - **Validator:** introduce a small error → diagnostics; fix → clean.
    - **Generator:** save a valid change → `src/generated/**` updates (Output
      channel **Metacode** if errors).

Stop. **weiter** or what failed.

---

## Step 4 — Examples MCP smoke (run-specs)

Still in the Preview / `examples/` workspace. Start a fresh API (and Vue if
desired):

```sh
npm start
```

(`start` uses API `:memory:` + Vue.) Or only the API:

```sh
TODO_DB=:memory: PORT=3000 npm run start:memory --prefix todo-api
```

Manual agent gate — point them at the skill, do not invent a substitute
checklist:

- `examples/.agents/skills/run-specs/SKILL.md` — all specs under
  `todo-api/specs/` via `todomcp`

Step 2 (`qa:examples` / `verify-mcp.mjs`) already exercises the MCP tools
mechanically; `test-mcp-tools` is not part of the release gate. They (or an
agent in that workspace) run `run-specs` and report the verdict. Down hosts /
missing MCP namespace are hints per the skill, not automatic fails.

Stop. **weiter** when the audit is acceptable, or paste what failed.

---

## Step 5 — Version bump

Bump **before** packaging so the VSIX filename and extension version match the
release. Ask which bump: **patch** (default), **minor**, or **major**. Read the
current version from the root `package.json` and state the resulting next
version. Do not invent a version the user did not choose. Wait for the choice.

The bump must be **higher** than any already-published `@toolfactory.dev/metacode`
on npm (same version cannot be republished). Nested `todo-api` / `todo-vue` /
`todo-mcp` versions stay untouched.

After they choose, hand this block (replace `patch` with their choice). Cwd:
repo root. Do not run `npm version` (it commits/tags). Do not commit here.

```sh
npm run bump -- patch
npm install
```

They confirm every listed `package.json` and the lockfile show the new version
(root, language `@toolfactory.dev/metacode`, examples, extension + pinned
`@toolfactory.dev/metacode` dependency) — or paste the error.

Stop. **weiter** or the error.

---

## Step 6 — VSIX

Required before a GitHub Release. Skip only when the user stopped after the
checks. Run only after the version bump so
`extension/metacode-extension-X.Y.Z.vsix` matches the release version.

Cwd: repo root.

```sh
npm run package
```

They should see one `.vsix` under `extension/` (vsce names it
`metacode-extension-<version>.vsix`). `build:prepare` copies `LICENSE` and
`examples/`, then runs `scripts/strip-examples.mjs`.

Do not publish this file yet.

Stop. **weiter** or the error.

---

## Step 7 — npm publish `@toolfactory.dev/metacode`

Cwd: repo root. Requires npm auth for Org `toolfactory.dev`. Publish is
**public**. Same version as the VSIX / monorepo.

```sh
npm run publish:metacode
```

Expect `+ @toolfactory.dev/metacode@X.Y.Z`. If 403/402, fix auth/billing before
continuing — do not skip. A normal release always publishes this package with
the VSIX.

Stop. **weiter** or the error.

---

## Step 8 — Review, commit message, tag, push, GitHub Release

Stop if steps 1–7 are not confirmed. Never force-push, never skip hooks, never
update git config. You never run commit / tag / push / `gh` yourself.

### 8a — Your review + commit message (IDE commit)

At repo root, run readonly git yourself (`status`, `diff`, recent `log`). Then:

1. **Secrets:** refuse anything that looks like secrets (`.env`, credentials,
   tokens, private keys). Do not hand a commit message until that is clear.
2. **Short change review:** a few bullets — what ships, anything odd or
   missing for this release. Keep it brief. Call out unstaged files that should
   be included (they stage in the IDE).
3. If ok: give **only** a ready-to-paste **commit message** in a fenced text
   (or plain) block — title `Release vX.Y.Z`, short body optional. Do **not**
   hand `git add` / `git commit` shell commands; they commit in the IDE.

Stop. Wait for **weiter** after they have committed (and ideally pushed the
branch from the IDE, or say they will push with the tag).

### 8b — Tag + push tag

After the commit is confirmed (**weiter**), hand **one** block for the
annotated tag and pushes (fill in `X.Y.Z`). Do not move an existing tag.

```sh
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin HEAD
git push origin vX.Y.Z
```

If they already pushed the branch from the IDE, `git push origin HEAD` is a
no-op / fast confirm — keep it in the block anyway. Stop. **weiter** or the
error.

### 8c — GitHub Release

After tag push is confirmed (**weiter**), hand the VSIX release (VSIX from
step 6):

```sh
npm run vsix:release
```

(`gh release create` with `extension/metacode-extension-X.Y.Z.vsix`). If the
VSIX is missing or has the wrong version, hand `npm run package` again first
and wait, then this block. If `gh` is not authenticated, stop and say so — do
not log in for them.

Ask them to paste the release URL back. Stop. **weiter** or the error.

---

## Step 9 — Marketplaces (later)

Do not hand these commands unless the user explicitly says to publish to a
marketplace in this run. The **extension** package stays `"private": true`;
`@toolfactory.dev/metacode` is the npm publish. License is MIT (`LICENSE` at
the repo root; the extension build copies it). Marketplace is not part of the
release.

Still required before a marketplace publish, and not done yet:

- `"private": true` removed from the **extension** package that is published
- a `repository` field (`vsce package` still uses `--allow-missing-repository`)
- publisher `toolfactory` logged in (`npx @vscode/vsce login toolfactory`)

When the user says those are resolved, one marketplace per confirmation. Do not
publish both just because one was requested.

VS Code Marketplace. Cwd: `extension/`.

```sh
npx @vscode/vsce publish
```

Open VSX. Cwd: `extension/`. They must have `OVSX_PAT` set in that shell.

```sh
npx ovsx publish
```

Stop after the block. **weiter** or the error. Ask them for the marketplace URL.

---

## Done

Summarize which steps passed, failed, or were skipped, from their replies only.
For a finished release, include the version, the tag, and the GitHub Release
URL they pasted. List follow-ups only for failures or for marketplace work that
was left for later.
