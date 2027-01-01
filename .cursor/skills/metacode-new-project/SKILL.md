---
name: metacode-new-project
description: >-
    Creates a new Metacode consumer project from the health skeleton via
    metacode init. Use when the user asks for a new Metacode project, a new app
    skeleton, metacode init, or to start an app such as time tracking with
    Metacode. Does not scaffold files by hand.
---

# New Metacode project

Consumer flow: published VSIX + npm pins. Source of truth is `metacode init`.
Do **not** write the skeleton yourself, copy the Todo demo, or start Preview.

Maintainer language work stays in `metacode-preview-reload`. Mention it only if
the user is changing the language in this repo.

## Progress

```
New project:
- [ ] 1 Name + directory
- [ ] 2 metacode init
- [ ] 3 Check skeleton files
- [ ] 4 User opens the new folder as workspace
- [ ] 5 Pins vs installed VSIX
- [ ] 6 setup + start
- [ ] 7 Health check (API, UI)
```

## Step 1 — Name + directory

If missing, ask for **project name** and **target directory**.
Default directory: `./<slug>` from the name.

The target must be missing or empty. Init aborts on a non-empty folder.

## Step 2 — Init

Do not invent folders, `.mcode`, adapters, or pins.

**This repo, before the next publish** (cwd = `toolfactory-metacode`):

```sh
node language/bin/metacode.js init --name '<name>' --dir '<dir>'
```

**Published CLI** (cwd = parent of the new folder):

```sh
npx metacode init --name '<name>' --dir '<dir>'
```

If init fails, quote the error and stop.

## Step 3 — Check skeleton

Expect at least:

- `api/health.mcode`, `api/health.api`
- `ui/health.mcode`, `ui/health.ui`
- `mcp/health.mcp`
- `mcp/specs/public/01-get-health.md`
- `.cursor/mcp.json`

Module name in v1 is `health`. Do not rename it in this skill.

## Step 4 — Workspace

Ask the user to open the **new folder** as the Cursor workspace so
`.cursor/mcp.json` resolves. Wait for **ok** / **weiter**.

## Step 5 — Pins

Installed Metacode and MCP extensions must match the npm pins in the new
project (`@toolfactory.dev/metacode`, `@toolfactory.dev/mcp`,
`@toolfactory.dev/mcp-runtime`). If they differ, stop and say so.

## Step 6 — setup + start

Cwd: the new project folder.

```sh
npm run setup
npm run start
```

Ask the user to run these (or run `setup` if they asked you to). Do not start
Preview. Ports: API `3000`, UI `5183`.

If setup fails because the pinned published Metacode cannot generate `.api` /
`.ui`, stop: the skeleton needs the matching published version.

## Step 7 — Health check

After start:

- `GET http://127.0.0.1:3000/api/health` → `ok` and `timestamp`
- UI: `http://127.0.0.1:5183`

Do not run the public spec unless the user asks. Specs only via MCP
(`healthmcp`), never curl as a spec stand-in. No UI spec.

## Guardrails

- Do not hand-edit MCP catalogs or `src/generated/**`
- Do not copy `examples/` or the Todo demo
- Do not add a database, auth, or IdP in this flow
- Generator bugs: report / wait for release — no `rebuild:extension` here
