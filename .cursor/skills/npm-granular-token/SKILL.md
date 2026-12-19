---
name: npm-granular-token
description: >-
    Create a new npm Granular Access Token for publishing
    @toolfactory.dev/metacode from the CLI, and store it in the gitignored repo
    .npmrc. Use when the user asks for a new npm PAT, Granular Access Token,
    npm login, npm whoami E401, or publish E404/E401 because CLI auth failed.
    Browser login is not CLI auth.
---

# npm Granular Access Token (CLI publish)

Browser login on npmjs.com does **not** authenticate the CLI. Direct publish of
`@toolfactory.dev/metacode` needs a valid token in the **repo root** `.npmrc`
(gitignored; overrides `~/.npmrc`).

Never print, paste, or quote a token in chat, logs, or commit messages.

## Form: New Granular Access Token

npmjs.com → profile picture → **Access Tokens** → **Generate New Token**.

| Field | Value |
| --- | --- |
| Token name | `toolfactory-metacode-publish` (or similar) |
| Description | optional, e.g. `CLI publish @toolfactory.dev/metacode` |
| Bypass two-factor authentication | **on** for local `npm publish` without OTP |
| Allowed IP Ranges | empty |
| Packages and scopes → Permissions | **Read and write (publish and stage)** |
| Packages and scopes → Select Packages | **Only select packages and scopes** → `@toolfactory.dev` |
| Organizations | **No access** |
| Expiration | a future date (at least 1 day) |

Then **Generate Token** and copy the token once (it is not shown again).

Do **not** choose **Read and write (stage only)**: `npm run publish:metacode`
publishes directly, not via `npm stage publish`.

Organization access does not grant package publish rights.

### Bypass 2FA

Until **2027-02-28**, a bypass-2FA token can still publish directly. After that
date npm expires those tokens. Direct publish then needs a token **without**
bypass and an interactive 2FA OTP, or trusted publishing.

## Store the token

In the repo root, replace the old line in `.npmrc` (file stays gitignored):

```ini
//registry.npmjs.org/:_authToken=<new-token>
@toolfactory.dev:registry=https://registry.npmjs.org/
```

If a stale token in `~/.npmrc` still confuses you, update or remove that line
there too. This repo still uses the root `.npmrc`.

## Check

Cwd = Metacode repo root:

```sh
npm whoami
```

Expect the npm username. `E401` means the token is missing, expired, revoked,
or not in the `.npmrc` that npm actually reads (`npm config get userconfig`
and cwd).

Do not run `npm login` unless the user asks. Do not publish from this skill;
release publish stays in `metacode-release`.
