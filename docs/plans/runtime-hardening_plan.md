## Runtime hardening (plain TS, no dependency)

status: approved  
created: 2026-11-15

## Context

An evaluation of [Effect](https://effect.website) as a runtime under generated flows ended **No-Go**: it puts framework types into generated flows (README: "Framework cancer") and adds about 55 MB of dependency. Three concepts from that evaluation fit the README principles and are adopted here in plain TypeScript.

- **The original error is never lost** (Effect's "Cause" idea). A generated _query_ journaled in its `catch` without a guard, so a failing journal write replaced the real error. Commands already guarded it.
- **Nesting belongs to the call chain, not the instance** (Effect's fiber-local context). The example adapter `examples/todo-api/app/src/adapters/sqlite/todoDb.ts` counted `runDepth` per adapter, so concurrent commands shared one SQLite transaction. A failing command's ROLLBACK silently dropped a concurrent write that had reported success. That breaks the README promise that the journal reflects what happened.
- **Journal factoring.** A `journalWriter` helper replaces the repeated nine-field journal record in every generated flow, with zero dependencies.

## Not adopted

| Concept                                            | Reason                                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `effect` package, `Effect` types in generated code | Framework types in flows, about 55 MB                                                                   |
| Context/Layer                                      | `deps` is already explicit DI. Simulation is bag-based, so a layer swap would change semantics          |
| Clock/TestClock                                    | Pins (`options.id/timestamp`) plus `deps.now` already make time travelable                              |
| Match / TaggedError                                | TS `never` is shorter. `DomainError instanceof` is used by the HTTP adapter and tests                   |
| Schema validation                                  | Real gap (`/dev/execute` copies the raw body into the bag), but a feature of its own. Separate decision |
| Retry / timeout / Schedule                         | No requirement yet                                                                                      |
| Spawn errors into journal                          | Spawned commands already journal their own errors. Remaining `console.error` is adapter-level only      |

## Guardrails

- No DSL or grammar change. Handwritten `*Functions` keep their interfaces.
- No new dependency. `AsyncLocalStorage` comes from `node:async_hooks` (stdlib).
- Generated code changes only via the generator (`npm run generate`). Never hand-edit `generated/`.
- `.cursor/rules/*` apply.

## Changes

1. **Query error journal can't mask the error** (generator).
   - The query emitter wraps the catch-journal write in `try { … } catch {}`, like the command emitter.
     - Tests: `language/src/generator/emit-calls.test.ts`, plus a runtime test in `examples/todo-api/app/src/todo/test/journalErrors.test.ts`.
2. **Call-local transactions** (example adapter `todoDb.ts`).
   - An `AsyncLocalStorage<true>` marks "inside a transaction" for the current call chain. A nested `call` joins it. An outermost call takes a per-adapter promise-chain lock, then runs BEGIN/COMMIT/ROLLBACK as before.
     - `spawn` decides "queue vs run now" from the same context. The journal still defers while any domain transaction is open, because the journal connection shares the database.
     - Test: `transactionRollback.test.ts` asserts that in both orders the healthy row survives and the failing call rolls back.
     - `shortcut: serializes all domain transactions per process, move to per-connection isolation if throughput matters.`
3. `journalWriter` **helper** (generator).
   - The generated journal module exports `journalWriter`. Flows call `journal(stage, { outcome | error })`.
     - `bagForJournal` credential redaction lives in the helper.
     - Journal records are unchanged. About −3,800 generated lines.

## Verification

- `npm run qa` is green: language 33/33, todo-api 17/17, orders-stream 2/2, e2e 9+9, MCP smoke 7/7.
- Merging to `main` is the developer's decision.
