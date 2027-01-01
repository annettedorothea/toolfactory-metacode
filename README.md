> _"Complexity kills. It sucks the life out of developers, it makes products difficult to plan, build and test, it introduces security challenges, and it causes end-user and administrator frustration."_
>
> — Ray Ozzie, October 28, 2005

## Complexity still kills — with AI, even faster

Ray Ozzie wrote this more than 20 years ago.
And it is still just as relevant today.

Software has two kinds of complexity:

- **Essential** — the hard parts of the problem itself: rules, edge cases, what “done” means for the business.
- **Accidental** — everything we invent on the way: frameworks, tangled state, non-determinism, clever shortcuts that rot.

AI accelerates both. It can help you understand a domain faster — or bury you in accidental complexity at unprecedented speed. Metacode is biased toward shrinking the accidental half so the essential half stays visible.

### Accidental complexity Metacode pushes back on

**Time.** A system today is not the same system tomorrow. Time makes flows hard to reproduce, hard to test, and hard to debug. Metacode makes time travelable: non-deterministic values (`id`, `timestamp`, …) are pinned, runs leave a journal, and Dev can replay or override those pins.

**Traceability.** When something breaks, most stacks leave you guessing: skim logs, stare at code, hope for a hunch. Metacode writes a full journal of what ran — and you can replay it — so finding the bug is inspection, not archaeology.

**External systems.** Integrations are often unfinished at project start, test data is thin, and some backends are costly or unsafe to hit on every run. On Dev `/dev/execute`, optional gateway stubs return configured values without touching the real system; Product `/api` always calls live gateways.

**GET with side effects.** The developer’s nightmare: a “read” that mutates. Commands change state; queries only assemble a result. The language does not let a query declare effects.

**Big ball of mud.** Pretty folders do not untangle a spider web — they just paint some threads a nicer color. Things that have nothing to do with each other must be separated, or coupled only loosely. Metacode forces a shape (modules, lookups / effects / gateways, `call` vs `spawn`) that humans and agents cannot casually escape.

**Framework cancer.** Some frameworks grow through the whole app until every upgrade is a nightmare. The best dependency is the one you do not have. The second-best is boxed in a small adapter and does not leak into orchestration. Hand-written I/O stays in adapters; generated flows stay free of framework types.

### Essential complexity: make the problem shareable

Essential complexity does not go away — you have to _see_ it with the people who own the problem. Metacode’s bet is a thin, executable vocabulary for that conversation: types, named outcomes, and the difference between reading, deciding, and changing. The `.mcode` file is the shared surface — readable by the team, enforceable by the generator, usable by an agent — so domain understanding accumulates in one place instead of scattering into tickets, chats, and framework glue.

Dev MCPs make that conversation runnable: simulate flows, inspect journals, try “what if” without hardening the product path. Specs stay in natural language and are executed via MCP while behavior is still being explored; once it is locked down, the same intent can harden into regression tests. Until then they remain NL — readable by domain owners, runnable by agents.

---

# toolfactory-metacode

DSL (`.mcode`) → generated TypeScript app flows, plus a Todo demo and a VS Code / Cursor extension.

Cheatsheet (layers, pin/set/gateway, command vs query, API vs Vanilla FE): [`examples/cheatsheet.md`](examples/cheatsheet.md) — also via **Metacode: Open Cheatsheet** in the extension.

| Path         | Role                                                           |
| ------------ | -------------------------------------------------------------- |
| `language/`  | Langium grammar, validator, CLI (`metacode init` / `generate`) |
| `extension/` | Language support + generate-on-validate                        |
| `examples/`  | Demo mini-monorepo + cheatsheet (ships in the VSIX)            |

```sh
npm install
npm run build
npm test          # language only
npm run qa        # local generate + format/lint/tc/test (language, extension, examples)
```

`npm run generate` rebuilds the language CLI and regenerates all demo `.mcode`,
`.api`, and `.ui` trees via `language/bin/metacode.js` (not the pinned examples npm package).

New project (published CLI): `npx metacode init` writes a health skeleton
(API, MCP, Vanilla UI). Then `npm run setup` and `npm run start` in that folder.

Demo after copy / in `examples/` (published/extension workflow — uses installed
`@toolfactory.dev/metacode`):

```sh
cd examples
npm run setup
npm run api       # and/or: npm run vanilla / npm run start:all
npm test
```

## Extension (VSIX)

```sh
npm run package
# → extension/metacode-extension-0.0.4.vsix
```
