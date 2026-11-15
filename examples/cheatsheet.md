# Metacode cheatsheet

`.mcode` describes **orchestration** (types + flow). Hand-written code fills **decisions** (`*Functions`) and **wiring** (adapters).

Reference demos: [`todo-api/app/todo.mcode`](todo-api/app/todo.mcode) + [`logging.mcode`](todo-api/app/logging.mcode) (API), FE split [`commons.mcode`](todo-web/vue/commons.mcode) / [`categories.mcode`](todo-web/vue/categories.mcode) / [`todos.mcode`](todo-web/vue/todos.mcode) (Vue + Vanilla copies). Shared DOM e2e: [`todo-e2e`](todo-e2e/).

---

## Module shape

```text
module name
version v1

type … { … }

lookups  { … }   // pure reads
effects  { … }   // state changes (domain or UI)
gateways { … }   // external I/O

command … { … }
query   … { … }
```

| Block               | Role                            | Implemented by           |
| ------------------- | ------------------------------- | ------------------------ |
| `type`              | Data shapes                     | generated TS types       |
| `lookups`           | Pure reads (DB, UI store, …)    | adapter                  |
| `effects`           | Mutations applied after outcome | adapter                  |
| `gateways`          | External APIs / systems         | adapter                  |
| `command` / `query` | Flow over a bag                 | generated + `*Functions` |

---

## Command vs query

|         | `command`                              | `query`                          |
| ------- | -------------------------------------- | -------------------------------- |
| Purpose | Change something (or drive UI)         | Read / assemble a result         |
| Body    | `pin` / `set` / `gateway`, then `on …` | `pin` / `set` / `gateway` only   |
| Outcome | `on name { effects; call?; spawn? }`   | none — return type is the result |
| Effects | yes                                    | no                               |

---

## Flow primitives

Every run has a **bag** (params + derived fields). Built-ins on every op: `id`, `timestamp`, optional `credential` (overridable via call options / Dev MCP).

| Keyword                                | Meaning                                                                                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pin name: Uuid \| Type`               | Nail down a non-deterministic value (ids, times, …) so runs stay reproducible — e.g. time-independent tests. `id`/`timestamp`/`credential` are always reserved; extra `pin`s are rare in demos. |
| `set name: Type`                       | Derive a bag field in `*Functions` (`setName(bag, lookups)`), often from lookup or gateway result.                                                                                              |
| `gateway Fn bagName: Type`             | Call a declared gateway; result lands in `bag.bagName`.                                                                                                                                         |
| `on outcome { … }`                     | Named path after `resolveOutcome` (e.g. `success`, `empty`, `conflict`).                                                                                                                        |
| `call (otherCmd)` / `call (mod.cmd)`   | Awaited via `deps.modules.<mod>.<cmd>({…})`; **same transaction**.                                                                                                                              |
| `spawn (otherCmd)` / `spawn (mod.cmd)` | Fire-and-forget via modules API; **own transaction** after commit.                                                                                                                              |

Effect binding in an outcome: `effectName` or `effectName bag: Type` (effects are **module-local** only).

**Module API** — generated `createXxxApi(deps)` closes over deps; UI/HTTP and `call`/`spawn` use `modules.<mod>.createTodo({…})` (no deps argument at the call site).

```text
command createTodo(description: String, categoryId: String, dueDate: DateTime?): { todo: Todo } {
  set done: Boolean
  set createdDateTime: DateTime
  on success {
    addTodo todo: Todo
    spawn (notifyTodoCreated, logging.log)   // same- + cross-module
  }
}
```

Hand-written counterpart (`src/<module>/createTodoFunctions.ts`): `setDone`, `setCreatedDateTime`, `resolveOutcome` → `'success'`.

**Multi-module demos** — FE: `commons` → `call (categories.loadForRoute)` / `call (todos.reloadTodos)`; BE: `todo` → `spawn (logging.log)`. One MCP catalog lists several modules via `metacode.config.json` `modules: […]`; Dev/Sim tool names are `{dev|sim}_{module}_{op}` (e.g. `dev_todos_newTodoChanged`, `dev_todo_createTodo`). Product MCP tool names stay unprefixed.

---

## Runtime architecture (short)

```text
HTTP / UI / MCP
      ↓
 generated command (deps.transaction.run) | query
      ↓  journal stages: beforePins → beforeResolve → afterResolve → beforeReturn
 *Functions (set* / resolveOutcome)
      ↓
 adapters: lookups · gateways · effects · transaction
      ↓
 DB / UI store (Pinia or mini-store) / external API
```

Each **command** runs in `deps.transaction.run('<module>.<op>', …)` (includes nested `call`). BE adapter maps that to a real DB transaction (key unused for now); client may use the key for loading indicators. Queries are not wrapped.

**Journal** — append-only log of bag snapshots per stage (plus outcome/error) for Dev/Sim inspection and debugging. You don’t declare it in `.mcode`; the generator wires it. On live product traffic (`!devExecute && !simulation`), a present `credential` is written as `XXXXXX`; Dev/Sim keep the real value.

**Adapters** — hand-written objects that implement the generated `*Lookups` / `*Effects` / `*Gateways` interfaces plus `transaction` / `spawn` (`src/adapters/…`). Keep I/O and persistence here, not in `*Functions`. FE `transaction.run(key, …)` may map selected keys to loading indicators; unmapped keys (e.g. keystrokes) are ignored. Transport only for auth: copy opaque header/cookie/token into `CallOptions.credential` and map `DomainError` kinds to protocol statuses (e.g. `unauthenticated` → 401). Do **not** decide allow/deny in the adapter.

**`*Functions`** — per command/query: fill `set*` fields and choose the outcome string. May use lookups; must not talk to HTTP/DB directly. **Auth, permissions, roles, and “may this caller do X?”** belong here (via `bag.credential` and lookups), not in HTTP/UI/MCP adapters. Todo-api demo: category create/update/delete require `demo-api-key`; other ops stay open.

---

## API vs Vue FE

### API (server domain)

- Lookups/effects → persistence (e.g. SQLite).
- Gateways → truly external services only.
- Commands write effects; `spawn` for side commands.
- Queries: `set` from lookups, return DTO.
- Pattern: validate in `resolveOutcome`, mutate via effects.

### Vue FE (client)

- Lookups/effects → UI state (drafts, lists, route, edit mode).
- Gateways → call into the HTTP API.
- Prefer `call` chains via `modules.commons|categories|todos.…`: UI event → local command → `submit*` (gateway) → `reload*`.
- Multiple `on` branches for keys/validation (`enter` / `esc` / `empty` / `conflict`).

| Concern         | API modules (`todo` + `logging`) | FE modules (`commons` / `categories` / `todos`) |
| --------------- | -------------------------------- | ----------------------------------------------- |
| Source of truth | DB via effects                   | Server via gateways; local UX via effects       |
| Follow-ups      | mostly `spawn` (same + cross)    | mostly `call` (same + cross)                    |
| Outcomes        | often one `success`              | many small UX outcomes                          |

---

## Checklist when writing `.mcode`

1. Types first (shared DTOs).
2. Declare lookups / effects / gateways before using them.
3. Put I/O in `gateways`, state changes in `effects`, reads in `lookups`.
4. Command: steps then at least one `on`; query: steps + return type, no `on`.
5. Name outcomes for `resolveOutcome` to return as strings.
6. Generate → fill new `*Functions` stubs → implement or extend adapters.
