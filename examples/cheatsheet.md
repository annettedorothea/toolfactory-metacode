# Metacode cheatsheet

`.mcode` describes **orchestration** (types + flow). Hand-written code fills **decisions** (`*Functions`) and **wiring** (adapters).

Reference demos: [`todo-api/app/todo.mcode`](todo-api/app/todo.mcode) + [`logging.mcode`](todo-api/app/logging.mcode) (API), FE split [`commons.mcode`](todo-web/vue/commons.mcode) / [`categories.mcode`](todo-web/vue/categories.mcode) / [`todos.mcode`](todo-web/vue/todos.mcode) (Vue + Vanilla copies). Shared DOM e2e: [`todo-e2e`](todo-e2e/).

---

## Delimiter rules

| Syntax | Meaning                                                                     |
| ------ | --------------------------------------------------------------------------- |
| `(…)`  | **Parameters** on declarations: `fetchTodos(categoryId: String): …`         |
| `{…}`  | **Blocks** (statements/members): module body, `on success {…}`, type bodies |
| `[…]`  | **Lists** of references: `call […]`, `spawn […]`                            |
| bare   | Keyword + name: `ensure canCreate`, `pin …`, outcome names                  |

`call` / `spawn` are follow-target **lists**, not statement blocks → `[]`, not `{}`.

```text
call [ createTodo ]
call [ todos.reloadTodos, todos.loadUserNames ]
spawn [ notifyTodoCreated, logging.log ]
ensure canCreate
```

---

## Module shape

```text
module name
version v1

type … { … }

lookups  { … }   // pure reads (optional; FE demos often omit)
effects  { … }   // state changes (domain or UI)
gateways { … }   // external I/O

command … { … }
query   … { … }
```

| Block               | Role                            | Implemented by           |
| ------------------- | ------------------------------- | ------------------------ |
| `type`              | Data shapes                     | generated TS types       |
| `lookups`           | Pure reads (DB, …)              | adapter                  |
| `effects`           | Mutations applied after outcome | adapter                  |
| `gateways`          | External APIs / systems         | adapter                  |
| `command` / `query` | Flow over a bag                 | generated + `*Functions` |

---

## Command vs query

|         | `command`                              | `query`                          |
| ------- | -------------------------------------- | -------------------------------- |
| Purpose | Change something (or drive UI)         | Read / assemble a result         |
| Body    | `pin` / assign / `ensure`, then `on …` | `pin` / assign / `ensure` only   |
| Outcome | `on name { effects; call?; spawn? }`   | none — return type is the result |
| Effects | yes                                    | no                               |

---

## Flow primitives

Every run has a **bag** (params + derived fields). Built-ins on every op: `id`, `timestamp`, optional `credential` (overridable via call options / Dev MCP).

| Keyword                          | Meaning                                                        |
| -------------------------------- | -------------------------------------------------------------- |
| `pin name: Uuid \| Type`         | Nail down a non-deterministic value so runs stay reproducible. |
| `field: T = lookups.fn`          | Read → bag; args from lookup signature ← bag.                  |
| `field: T = gateways.fn`         | I/O → bag; sim stubs on the result field.                      |
| `field: T = false` / `"…"` / `1` | Literal (Boolean / String / Integer / Float) → bag.            |
| `field: T = other` / `a.b`       | Bare bag path (no `bag.` prefix) → copy / unwrap.              |
| `field: T = compute`             | `computeField(bag)` hook — for real derivation only.           |
| `ensure name`                    | `ensureName(bag): void` — throw → fail, else continue.         |
| `on outcome { … }`               | Named path; sole `on` → auto (no hook), ≥2 → `resolveOutcome`. |
| `call [ … ]` / `spawn [ … ]`     | Follow-up **lists** (same tx / fire-and-forget).               |

Effect binding in an outcome: `effectName` or `effectName bag: Type` (effects are **module-local** only).

**Module API** — generated `createXxxApi(deps)` closes over deps; UI/HTTP and `call`/`spawn` use `modules.<mod>.createTodo({…})` (no deps argument at the call site).

```text
command createTodo(…): { todo: Todo } {
  categoryExists: Boolean = lookups.hasCategory
  ensure categoryPresent
  done: Boolean = false
  createdDateTime: DateTime = timestamp
  on success { addTodo todo: Todo }
}

command toggleTodo(todoId: String): { todo: Todo } {
  todoExists: Boolean = lookups.hasTodo
  currentlyDone: Boolean = lookups.isDone
  ensure todoPresent
  done: Boolean = compute
  updatedDateTime: DateTime = timestamp
  on success {
    toggleTodo todo: Todo
  }
}
```

Hand-written counterpart: only hooks that remain (`ensure*`, real `compute*`, and `resolveOutcome` when ≥2 outcomes) — all take **only** `bag`.

**Multi-module demos** — FE: `commons` → `call [ categories.loadForRoute ]` / `call [ todos.reloadTodos ]`; BE: `todo` → `spawn [ logging.log ]`. One MCP catalog lists several modules via `metacode.config.json` `modules: […]`; Dev/Sim tool names are `{dev|sim}_{module}_{op}` (e.g. `dev_todos_newTodoChanged`, `dev_todo_createTodo`). Product MCP tool names stay unprefixed.

**Product MCP from queries** — `productMcpCatalog` (`pathPrefix`, `modules`, `out`) emits queries only, named like the query, with `readOnlyHint: true`; a name used in two modules is an error. Optional `title: "…"` and `description: "…"` at the top of a query body become the tool texts. The app adds `POST <pathPrefix>/<module>/<query>` for queries only (todo-api: `/execute/todo/<query>` → `todomcp-queries`). Gateways of such queries must only read.

---

## Runtime architecture (short)

```text
HTTP / UI / MCP
      ↓
 generated command (deps.transaction.run) | query
      ↓  journal stages: beforePins → beforeResolve → afterResolve → beforeReturn
 *Functions (compute* / ensure* / resolveOutcome if ≥2 outcomes)
      ↓
 adapters: lookups · gateways · effects · transaction
      ↓
 DB / UI store (Pinia or mini-store) / external API
```

Each **command** runs in `deps.transaction.run('<module>.<op>', …)` (includes nested `call`). BE adapter maps that to a real DB transaction (key unused for now); client may use the key for loading indicators. Queries are not wrapped.

**Journal** — append-only log of bag snapshots per stage (plus outcome/error) for Dev/Sim inspection and debugging. You don’t declare it in `.mcode`; the generator wires it. On live product traffic (`!devExecute && !simulation`), a present `credential` is written as `XXXXXX`; Dev/Sim keep the real value.

**Adapters** — hand-written objects that implement the generated `*Lookups` / `*Effects` / `*Gateways` interfaces plus `transaction` / `spawn` (`src/adapters/…`). Keep I/O and persistence here, not in `*Functions`. FE `transaction.run(key, …)` may map selected keys to loading indicators; unmapped keys (e.g. keystrokes) are ignored. Transport only for auth: copy opaque header/cookie/token into `CallOptions.credential` and map `DomainError` kinds to protocol statuses (e.g. `unauthenticated` → 401). Do **not** decide allow/deny in the adapter.

**`*Functions`** — per command/query: fill `compute*` fields, run `ensure*`, and when there are ≥2 `on` paths choose the outcome string. A single `on name` is taken automatically (no `resolveOutcome`). Lookups/gateways are assigned in the generated flow; hooks see results on the bag. Must not talk to HTTP/DB directly. **Auth, permissions, roles, and “may this caller do X?”** belong in `ensure*` (and in `resolveOutcome` when branching) via `bag.credential` and assigned lookup fields, not in HTTP/UI/MCP adapters. Todo-api demo: category create/update/delete require `demo-api-key`; other ops stay open.

---

## API vs Vue FE

### API (server domain)

- Lookups/effects → persistence (e.g. SQLite).
- Gateways → truly external services only.
- Commands write effects; `spawn` for side commands.
- Queries: assign from lookups/gateways (plus `compute` when needed), return DTO.
- Pattern: lookup → `ensure` → `compute` → (auto sole outcome | `resolveOutcome`) → effects.

### Vue FE (client)

- Effects → UI state (drafts, lists, route, edit mode); lookups usually omitted.
- Gateways → call into the HTTP API (`field: T = gateways.fn`).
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
5. Use `[]` for `call` / `spawn`; bare name for `ensure`.
6. Name outcomes (`on …`); with ≥2, `resolveOutcome` returns those strings.
7. Generate → fill new `*Functions` stubs → implement or extend adapters.
