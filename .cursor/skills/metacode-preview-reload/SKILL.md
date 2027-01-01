---
name: metacode-preview-reload
description: >-
    Rebuild the Metacode language package and extension bundle so Extension
    Development Host picks up local DSL fixes. Use after language, generator,
    or LSP changes while dogfooding, when the user asks to reload preview, or
    when generate-on-validate looks stale.
---

# Metacode preview reload

Preview loads **bundled** `extension/out/language/main.cjs`, not live `language/src`.
After Language / generator / LSP edits, rebuild then reload the Preview window.

## Steps

1. Cwd = Metacode repo root (`toolfactory-metacode`).
2. Run:

```sh
npm run rebuild:extension
```

   (`build -w @toolfactory.dev/metacode` then `build -w metacode-extension`.)

3. If exit ≠ 0: quote the failure and stop. Do not claim Preview is updated.
4. Tell the user to run **Developer: Reload Window** in the **Preview** Cursor
   (Extension Host). You cannot reload that window yourself.
5. After reload: save a `.mcode` (or Metacode: Generate) so validate/generate use
   the new bundle.

## Notes

- App runtime (`node:http` API, Vite HMR) is separate — this skill only covers
  language + extension.
- Consumer apps’ CLI `metacode generate` uses their **npm pin** of
  `@toolfactory.dev/metacode`. For dogfooding generator changes, trust
  **Preview generate-on-validate**, not that CLI, until publish/bump.
- Optional faster loop later: `tsc -b -w` on language + `node esbuild.mjs --watch`
  in `extension/`; default remains one-shot `rebuild:extension`.
- Start Preview: `.vscode/launch.json` **preview metacode examples**,
  **preview toolfactory-portal**, or **preview toolfactory-mcp**, or
  `npm run preview:workspace` / `npm run preview:workspace -- <path>`.
  Preview disables only `toolfactory.metacode-extension` (installed VSIX vs
  Dev Host); other extensions (e.g. MCP VSIX) stay on.
  Open consumer apps as their **own** Cursor window so MCP resolves; keep
  metacode in a second window. QA / full release gate stays `preview:extension` +
  `metacode-qa`. Quick release rebuilds language + extension, then a short
  Preview check (reload, save one `.ui`).
