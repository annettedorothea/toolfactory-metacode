---
name: metacode-release
description: >-
    Release toolfactory-metacode: quality gates via metacode-qa, then version
    bump, npm publish of @toolfactory.dev/metacode, git tag, and a GitHub
    Release with the VSIX. Marketplace publish is a later step and stays off
    unless the user asks for it in this run. Use when the user asks for a
    release, to ship, tag, or publish a version. QA-only runs use metacode-qa.
    Shortened releases use metacode-quick-release.
disable-model-invocation: true
---

# toolfactory-metacode release

Release procedure for this repo. Quality gates first: follow
`.cursor/skills/metacode-qa/SKILL.md` (steps 0–3). Version, npm publish,
tag, and GitHub Release only after the user confirms each of those. Marketplace
publish is not part of a normal release. A shortened release uses
`.cursor/skills/metacode-quick-release/SKILL.md` instead of this file.

Run steps in order. Do not skip a failed gate. Stop and fix (or ask) before the
next step.

If the user only wants the checks, run `metacode-qa` and stop. Do not bump,
publish, package, commit, or tag. A local VSIX still needs publish (step 6) so
`examples/` can install the new `@toolfactory.dev/metacode`, then steps 7–8.

Demo package: mini-monorepo at `examples/` (`todo-api/app`, `todo-ui/*`, MCP
packages; self-contained; no language `bin` required to `build`/`start`). Demos
depend on the **published** npm package `@toolfactory.dev/metacode` (same
version), not a workspace link.

Repo: `annettedorothea/toolfactory-metacode`. One version for the monorepo
(root, language, extension, examples). Tag form `vX.Y.Z` matches that version
and the published `@toolfactory.dev/metacode` package. The GitHub Release asset
is the VSIX from `npm run package`. A normal release publishes **both** the npm
CLI/language package and the VSIX (same version).

**Order (why):** bump → **root audit green before publish** (do not ship a
known-vulnerable root tree) → publish so demos can resolve `X.Y.Z` →
`examples` install + audit → **then** package the VSIX so it ships a
consistent `examples/` tree (incl. lockfile). Examples cannot be audited on
the new pin until the package exists on npm; that gate stays after publish and
blocks VSIX, not the npm publish itself.

## Who runs commands

The user runs the release shell commands (qa, bump, publish, examples install,
package, tag, tag-push, `vsix:release`). They **commit and push the branch in
the IDE** (step 9a). You do not run those for them.

Exception — **step 9 review only:** you may run readonly `git status` /
`git diff` / `git log` yourself to check for secrets and do a short change
review. You still never `git add`, `commit`, `tag`, `push`, or `gh`.

The version bump is a script the user runs (step 4); you do not edit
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

| Gate                                        | Command                                                             | Manual |
| ------------------------------------------- | ------------------------------------------------------------------- | ------ |
| Quality gates (pin, qa, Preview, specs)     | skill `metacode-qa` (steps 0–3)                                     | mixed  |
| Version bump + root lockfile                | `npm run bump` + `npm install`                                      | ask    |
| Root audit (before publish)                 | `npm audit`                                                         | —      |
| npm publish `@toolfactory.dev/metacode`     | `npm run publish:metacode`                                          | ask    |
| Examples install + examples audit           | `npm install --prefix examples` + `npm run audit --prefix examples` | ask    |
| VSIX (after demos resolve published pkg)    | `npm run package`                                                   | —      |
| Commit, tag `vX.Y.Z`, push, GitHub Release  | `git` / `npm run vsix:release`                                      | ask    |
| VS Code Marketplace / Open VSX              | later                                                               | ask    |

Quality-gate details (pin, `qa`, Preview, `run-specs`) live in `metacode-qa`.

## Progress board

Copy and update as you go. Show it with each step’s command block.

```
Release Progress:
- [ ] 0–3 Quality gates (`metacode-qa`)
- [ ] 4 Version bump
- [ ] 5 Root audit (before publish)
- [ ] 6 npm publish @toolfactory.dev/metacode
- [ ] 7 Examples install + examples audit
- [ ] 8 VSIX
- [ ] 9 Commit, tag, push, GitHub Release
- [ ] 10 Marketplace (only if the user asked)
```

---

## Steps 0–3 — Quality gates

Follow `.cursor/skills/metacode-qa/SKILL.md`. In a release the user still runs
the shell commands from that skill (`qa`, pin install if needed); hand one
block per step and wait for **weiter**. Preview and specs stay manual.

Do not start step 4 until `metacode-qa` steps 0–3 are confirmed.

---

## Step 4 — Version bump

Bump pins the monorepo and demo deps to the release version. Ask which bump:
**patch** (default), **minor**, or **major**. Read the current version from the
root `package.json` and state the resulting next version. Do not invent a
version the user did not choose. Wait for the choice.

The bump must be **higher** than any already-published `@toolfactory.dev/metacode`
on npm (same version cannot be republished). Nested demo package versions
(`todo-api/app`, `todo-ui/*`, MCP packages) stay untouched.

After they choose, hand this block (replace `patch` with their choice). Cwd:
repo root. Do not run `npm version` (it commits/tags). Do not commit here.

```sh
npm run bump -- patch
npm install
```

Root `npm install` refreshes the **root** lockfile (workspaces link local
`language/`). Do **not** run `examples` install yet — pins already point at the
unpublished version and will `ETARGET` until step 6. Ignore the default
`npm install` vulnerability footer; the gate is step 5 (`npm audit`).

They confirm listed `package.json` files show the new version (root, language,
examples umbrella, extension + pinned `@toolfactory.dev/metacode` in demo
packages) — or paste the error.

Stop. **weiter** or the error.

---

## Step 5 — Root audit (before publish)

Cwd: repo root. Gate the **root** tree before anything hits npm. Do **not**
run full `npm run audit` here — that also audits `examples/`, which still pins
the unpublished version.

```sh
npm audit
```

Expect **0 vulnerabilities**. If it fails, fix or ask — do **not** publish.
(The `npm install` summary after step 4 is not this gate.)

Stop. **weiter** or the error.

---

## Step 6 — npm publish `@toolfactory.dev/metacode`

Publish only after root audit is green. Still **before** examples install and
VSIX: demos resolve this package from the registry; without it, `examples`
cannot install and the VSIX would ship a stale/broken lockfile.

Cwd: repo root. Requires npm auth for Org `toolfactory.dev`. Publish is
**public**. Same version as the upcoming VSIX / monorepo.

```sh
npm run publish:metacode
```

Expect `+ @toolfactory.dev/metacode@X.Y.Z`. If 403/402/401/E404 PUT, fix
auth/billing before continuing — do not skip. CLI token steps: skill
`npm-granular-token`. Browser login is not CLI auth.

Stop. **weiter** or the error.

---

## Step 7 — Examples install + examples audit

Cwd: repo root. **Not** a second root audit — step 5 already gated that.
This step only: resolve the published `@toolfactory.dev/metacode` into
`examples/`, refresh that lockfile, then audit the **examples** tree (needed
before the VSIX copies it).

Publish can lag a minute or two on the registry. Hand a version check first
(replace `X.Y.Z` with the release version). Retry until it prints that version,
then:

```sh
npm view @toolfactory.dev/metacode version
# expect X.Y.Z — if older, wait and re-run; then:
npm install --prefix examples
npm run audit --prefix examples
```

Expect install ok and **0 vulnerabilities** in examples. If audit fails, fix
or ask — do not package yet.

Stop. **weiter** or the error.

---

## Step 8 — VSIX

Required before a GitHub Release. Run only after steps 6–7 so
`extension/metacode-extension-X.Y.Z.vsix` matches the release version **and**
ships `examples/` with a lockfile that resolves the published package.

Cwd: repo root.

```sh
npm run package
```

They should see one `.vsix` under `extension/` (vsce names it
`metacode-extension-<version>.vsix`). `build:prepare` copies `LICENSE` and
`examples/`, then runs `scripts/strip-examples.mjs` (drops `node_modules` /
build artifacts; keeps lockfiles).

Do not publish this file yet (GitHub Release is step 9c).

Stop. **weiter** or the error.

---

## Step 9 — Review, commit message, tag, push, GitHub Release

Stop if steps 0–8 are not confirmed. Never force-push, never skip hooks, never
update git config. You never run commit / tag / push / `gh` yourself.

### 9a — Your review + commit message (IDE commit)

At repo root, run readonly git yourself (`status`, `diff`, recent `log`). Then:

1. **Secrets:** refuse anything that looks like secrets (`.env`, credentials,
   tokens, private keys). Do not hand a commit message until that is clear.
2. **Short change review:** a few bullets — what ships, anything odd or
   missing for this release. Keep it brief. Call out unstaged files that should
   be included (they stage in the IDE).
3. If ok: give **only** a ready-to-paste **commit message** in a fenced text
   (or plain) block — title `Release vX.Y.Z`, short body optional. Do **not**
   hand `git add` / `git commit` / branch-`push` shell commands; they commit
   and push the branch in the IDE.

Stop. Wait for **weiter** after they have committed and pushed the branch.

### 9b — Tag + push tag

After the branch push is confirmed (**weiter**), hand **one** block for the
annotated tag and **tag** push only (fill in `X.Y.Z`). Do not move an existing
tag. Do not push the branch again.

```sh
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
```

Stop. **weiter** or the error.

### 9c — GitHub Release

After tag push is confirmed (**weiter**), hand the VSIX release (VSIX from
step 8):

```sh
npm run vsix:release
```

(`gh release create` with `extension/metacode-extension-X.Y.Z.vsix`). If the
VSIX is missing or has the wrong version, hand `npm run package` again first
and wait, then this block. If `gh` is not authenticated, stop and say so — do
not log in for them.

Ask them to paste the release URL back. Stop. **weiter** or the error.

---

## Step 10 — Marketplaces (later)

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
