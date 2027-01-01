---
name: metacode-quick-release
description: >-
    Shortened release for toolfactory-metacode: pre-check the diff, then agent-run
    pin/qa/audit/package, short Preview check, npm publish, tag, and GitHub
    Release. Use when the user asks for a quick release, shortened release, or
    this skill. Full release stays metacode-release.
disable-model-invocation: true
---

# toolfactory-metacode quick release

Short path when the user asks for a quick or shortened release. Full release
stays `.cursor/skills/metacode-release/SKILL.md`. Marketplace stays off unless
the user asks for it in this run.

Do not start the short path until the user confirms the pre-check. If the
pre-check recommends a full release and the user agrees, switch to
`metacode-release`.

Never commit, tag, push, or run `gh`. The user commits and pushes the branch
in the IDE. Publish, tag-push, and GitHub Release stay with the user.

## Pre-check (every run)

Readonly at repo root: `git status`, `git diff`, `git log` / diff since the
last `vX.Y.Z` tag.

Then tell the user, briefly:

- what changed (language, extension, examples UI/generate, API/MCP, docs)
- recommendation **Quick** or **full**, with one sentence why
- whether MCP specs can be skipped

Wait for confirmation. No confirmation → do not continue.

Signals for **full** (recommendation, not automatic):

- API, MCP, Auth, IdP, specs, or demo runtime that `run-specs` would catch
- Preview / Extension Host behaviour a single `.ui` save would not show
- long gap since the last release, or an unclear diff
- a previous quick skipped something that then broke

Signals for **Quick**:

- docs, skills, language/generator covered by existing tests
- UI grammar / validator / generate covered by `qa` and the short Preview check
- examples only as generate/docs follow-through, without new API/MCP behaviour

Skip `run-specs` only when the pre-check allows it **and** `npm run qa` is green.
Otherwise run specs (user starts `start:all` and OAuth) or switch to full release.

## Who runs commands

The agent runs: pin check, `npm run qa`, language + extension rebuild, bump
after the user chooses the version, root `npm audit`, examples install + audit
after publish, `npm run package`.

The user runs: `npm run publish:metacode`, IDE commit and branch push, tag
push, `npm run vsix:release`, Preview reload and saving one `.ui`.

If an agent step fails: show the output, fix or ask, do not continue.

Do not skip: bump before publish, root audit before publish, examples install
only after publish, VSIX only after the examples lockfile resolves the new pin.

## Progress board

```
Quick Release Progress:
- [ ] Pre-check (diff, Quick vs full, specs skip?)
- [ ] Pin + root qa
- [ ] Short Preview (rebuild, reload, save one .ui)
- [ ] Specs (only if pre-check requires them)
- [ ] Version bump
- [ ] Root audit
- [ ] npm publish @toolfactory.dev/metacode
- [ ] Examples install + examples audit
- [ ] VSIX
- [ ] Commit, tag, push, GitHub Release
```

## Steps

### 1 — Pin + qa

Cwd: repo root. Run the pin block from `metacode-qa` step 0, then `npm run qa`.
Do not skip `generate`. Stop on failure.

### 2 — Short Preview

Rebuild so Preview loads the new bundle (there is no `rebuild:extension` script):

```sh
npm run build -w @toolfactory.dev/metacode && npm run build -w metacode-extension
```

Ask the user to **Developer: Reload Window** in the Preview window, save one
`.ui` (for example `examples/todo-ui/vanilla/todos.ui`), and confirm that
`src/ui/generated/` stays current. Skip the full Preview sweep unless the
pre-check required it. Wait for **weiter** / **ok**.

### 3 — Specs

Only if the pre-check required them. Follow `examples/.cursor/skills/run-specs/SKILL.md`.
User starts `npm run start:all`. Otherwise mark specs skipped.

### 4 — Version bump

Ask **patch** (default), **minor**, or **major**. Read the current version from
root `package.json` and state the next version. Wait for the choice. The new
version must be higher than the published `@toolfactory.dev/metacode`.

Then run (replace `patch` with their choice). Do not `npm version`. Do not
`examples` install yet.

```sh
npm run bump -- patch
npm install
```

### 5 — Root audit

```sh
npm audit
```

Expect 0 vulnerabilities. Do not run `npm run audit` here (examples still pin
the unpublished version). Do not publish on failure.

### 6 — npm publish

Hand this block. Cwd: repo root. Wait for **weiter**. Auth failures: skill
`npm-granular-token`.

```sh
npm run publish:metacode
```

### 7 — Examples install + audit

After publish, check the registry then install (replace `X.Y.Z`):

```sh
npm view @toolfactory.dev/metacode version
npm install --prefix examples
npm run audit --prefix examples
```

Expect `X.Y.Z` and 0 vulnerabilities.

### 8 — VSIX

```sh
npm run package
```

Expect `extension/metacode-extension-X.Y.Z.vsix`. Do not upload yet.

### 9 — Commit, tag, GitHub Release

Same as `metacode-release` step 9: readonly review, commit message only, wait
for IDE commit + branch push, then hand tag commands, then `npm run vsix:release`.
Ask for the release URL.

## Done

Summarize the pre-check, which steps passed, failed, or were skipped. Include
version, tag, and the GitHub Release URL the user pasted.
