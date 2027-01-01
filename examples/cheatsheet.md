# Metacode cheatsheet

`.mcode` describes **orchestration** (types + flow). Hand-written code fills **decisions** (`*Functions`) and **wiring** (adapters).

New project: `npx metacode init` (health skeleton). Maintainer preview of this repo stays a separate loop.

Reference demos: [`todo-api/app/todo.mcode`](todo-api/app/todo.mcode) + [`logging.mcode`](todo-api/app/logging.mcode) (API), FE split [`commons.mcode`](todo-ui/vanilla/commons.mcode) / [`categories.mcode`](todo-ui/vanilla/categories.mcode) / [`todos.mcode`](todo-ui/vanilla/todos.mcode).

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

|         | `command`                                                | `query`                          |
| ------- | -------------------------------------------------------- | -------------------------------- |
| Purpose | Change something (or drive UI)                           | Read / assemble a result         |
| Body    | `pin` / assign / `ensure`, then `on …`, optional `catch` | `pin` / assign / `ensure` only   |
| Outcome | `on name { effects; call?; spawn? }`                     | none — return type is the result |
| Effects | yes                                                      | no                               |

---

## Flow primitives

Every run has a **bag** (params + derived fields). Built-ins on every op: `id`, `timestamp`, optional `credential` (overridable via call options / Dev MCP).

| Keyword                          | Meaning                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `pin name: Uuid \| Type`         | Nail down a non-deterministic value so runs stay reproducible.                                            |
| `field: T = lookups.fn`          | Read → bag; args from lookup signature ← bag.                                                             |
| `field: T = gateways.fn`         | I/O → bag; optional Dev stub on the result field.                                                         |
| `field: T = false` / `"…"` / `1` | Literal (Boolean / String / Integer / Float) → bag.                                                       |
| `field: T = other` / `a.b`       | Bare bag path (no `bag.` prefix) → copy / unwrap.                                                         |
| `field: T = compute`             | `computeField(bag)` hook — for real derivation only.                                                      |
| `ensure name`                    | `ensureName(bag): void` — throw → fail, else continue.                                                    |
| `on outcome { … }`               | Named path; sole `on` → auto (no hook), ≥2 → `resolveOutcome`.                                            |
| `catch { … }`                    | After any throw in the command (steps, effects, `call`). Not an outcome; `on error` would be a name only. |
| `call [ … ]` / `spawn [ … ]`     | Follow-up **lists** (same tx / fire-and-forget).                                                          |

Effect binding in an outcome or `catch`: `effectName` or `effectName bag: Type` (effects are **module-local** only).

`catch` (commands only, no `try`): journal `failed`, then bag `error: CatchError` (`message` always, plus optional `status` / `kind` / `code` when the error object has them), then the catch body, then **rethrow**. `CatchError` is a language type like `String`; do not declare it. Queries have no `catch`. Put `catch` on the command that does the failing work (e.g. gateway); a parent that only `call`s that command should not catch again, or `showError` runs twice.

```text
command submitCreateCategory() {
  created: Category = gateways.apiCreateCategory
  on success {
    call [commons.clearError]
  }
  catch {
    call [commons.showError]
  }
}
```

**Module API** — generated `createXxxApi(deps)` closes over deps; UI/HTTP and `call`/`spawn` use `modules.<mod>.createTodo({…})` (no deps argument at the call site). Follow-ups inherit `timestamp` and `credential`, with a fresh `id`.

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

**Multi-module demos** — FE: `commons` → `call [ categories.loadForRoute ]` / `call [ todos.reloadTodos ]`; BE: `todo` → `spawn [ logging.log ]`. One MCP catalog lists several modules via `metacode.config.json` `modules: […]`; Dev tool names are `dev_{module}_{op}` (e.g. `dev_todo_createTodo`). Product MCP tool names stay unprefixed.

---

## Runtime architecture (short)

```text
HTTP / UI / MCP
      ↓
 generated command (deps.transaction.run) | query
      ↓  journal stages: start → pinned → resolved → done | failed
 *Functions (compute* / ensure* / resolveOutcome if ≥2 outcomes)
      ↓
 adapters: lookups · gateways · effects · transaction
      ↓
 DB / UI store (mini-store) / external API
```

Each **command** runs in `deps.transaction.run('<module>.<op>', …)` (includes nested `call`). BE adapter maps that to a real DB transaction (key unused for now); client may use the key for loading indicators. Queries are not wrapped.

**Journal** — append-only log of bag snapshots per stage (plus outcome/error) for Dev inspection and debugging. You don’t declare it in `.mcode`; the generator wires it. On live product traffic (`!devExecute`), a present `credential` is written as `XXXXXX`; Dev keeps the real value.

**Adapters** — hand-written objects that implement the generated `*Lookups` / `*Effects` / `*Gateways` interfaces plus `transaction` / `spawn` (`src/adapters/…`). Keep I/O and persistence here, not in `*Functions`. FE `transaction.run(key, …)` may map selected keys to loading indicators; unmapped keys (e.g. keystrokes) are ignored. Transport only for auth: copy opaque header/cookie/token into `CallOptions.credential` and map `DomainError` kinds to protocol statuses (e.g. `unauthenticated` → 401). Do **not** decide allow/deny in the adapter.

**`*Functions`** — per command/query: fill `compute*` fields, run `ensure*`, and when there are ≥2 `on` paths choose the outcome string. A single `on name` is taken automatically (no `resolveOutcome`). Lookups/gateways are assigned in the generated flow; hooks see results on the bag. Must not talk to HTTP/DB directly. **Auth, permissions, roles, and “may this caller do X?”** belong in `ensure*` (and in `resolveOutcome` when branching) via `bag.credential` and assigned lookup fields, not in HTTP/UI/MCP adapters. Todo-api demo: writes require a portal JWT; category writes need role admin; users mutate only their own todos.

---

## API vs Vanilla FE

### API (server domain)

- Lookups/effects → persistence (e.g. SQLite).
- Gateways → truly external services only.
- Commands write effects; `spawn` for side commands.
- Queries: assign from lookups/gateways (plus `compute` when needed), return DTO.
- Pattern: lookup → `ensure` → `compute` → (auto sole outcome | `resolveOutcome`) → effects.

### Vanilla FE (client)

- Effects → UI state (drafts, lists, route, edit mode). Lookups read that store; implement `*Lookups` in `src/adapters/lookups.ts`.
- Queries assemble view DTOs (`routeView`, `shellView`, `categoryView`, `todoView`). Derived labels (`visibleTodos`, `itemsLeftLabel`, `allDone`) belong in query `compute*`, not in the HTML.
- HTML calls queries to render and commands to mutate. `src/ui/*` does not read the store. `mount` subscribes only as the redraw signal.
- `.ui` maps controls onto those commands and paints from query DTOs. Several `.ui` files in one project are catalogs; control names stay unique across files. Preview (`/preview.html`) shows one catalog with `styles.css`, plus query JSON and the command journal. The app calls the same control and form files and builds only the surrounding layout.
- Command params are event or instance values (`value`, `keyCode`, `todoId`, chosen `filter`). Route, drafts, and edit buffers come from lookups. `call` targets look up store values themselves.
- Gateways → call into the HTTP API (`field: T = gateways.fn`). Implement `*Gateways` in `src/adapters/gateways.ts`; call the generated HTTP client, then map onto the UI-port (`Boolean`, unwrap, 400/`found`, 409/`conflict`).
- Prefer `call` chains via `modules.commons|categories|todos.…`: UI event → local command → `submit*` (gateway) → `reload*`.
- Multiple `on` branches for keys/validation (`enter` / `esc` / `empty` / `conflict`).

### `.ui` (controls)

Header: `import` modules, optional `flavour vanilla`, required `state { … }`, then nodes. Widget kinds: `textField`, `datePicker`, `checkbox`, `button`, `custom`. Structure: `form`, `list … from query.field`, `if path` / `if path == path`.

```text
import todos

state {
  todoView
}

form newTodo {
  textField description {
    value from todoView.draft
    on input -> todos.newTodoChanged(value from event.value)
  }
  on submit -> todos.createTodo
}

list todo from todoView.visibleTodos {
  checkbox toggleTodo {
    checked from todo.done
    on change -> todos.toggleTodo(todoId from todo.id)
  }
  if todoView.editingId == todo.id {
    form editTodo { … }
  }
  if todoView.editingId != todo.id {
    custom todoItem {
      on dblclick -> todos.editTodo(todoId from todo.id)
    }
  }
}
```

- Maps **commands** only. Queries are the read API: `value from` / `checked from` / `label from` / `list from` / `if` read query fields (and list-item fields). Each `.ui` file declares its reads in `state { queryName }`. Paint paths may only use queries from that file’s `state`. Catalog JSON, Preview query JSON, and the Dev snapshot hook use the union of those `state` lists.
- Command params: `(param from source)`. Sources: `event.value` / `event.keyCode` / `event.checked`, `form.<field>`, `control.<param>`, query or list-item paths (`todo.id`), literals. Store lookups stay on the server.
- `custom` is a per-control hand file under `src/ui/controls/` (Todo: `todoItem`, `categoryItem`, `itemsLeft`). Display-only customs may omit events, with or without `label from`. Paths may nest (`shellView.error.message`). Truthy `if` accepts Boolean or object fields. `if` is a small conditional for edit vs view.
- Basic widgets (`button`, `textField`, `datePicker`, `checkbox`, `custom`) emit HTML from passed attrs. Label, class, placeholder live in the control file, not in `.ui`.
- Generate: always `src/ui/generated/{bindUi,preview,view,queries}.ts`; once (hand-editable) `src/ui/widgets/{attrs,textField,datePicker,checkbox,button}.ts`, `src/ui/controls/*`, and `src/ui/forms/*`. Form layouts and the preview view import the control files. Preview passes `views` (and `item` in lists) into each control and form. `queries.ts` exports `readUiQueries` and `attachUiQueries`. The app calls `attachUiQueries` only when `import.meta.env.DEV`; then `window.metacodeUiQueries()` returns the current `state` query DTOs. Override generated paths with `uiBind` / `uiPreview` in local `metacode.config.json`.
- UI catalog JSON (controls, events, bindings, referenced queries) is written only when local `metacode.config.json` sets `uiCatalog`. Demo path: [`todo-ui/vanilla/metacode.config.example.json`](todo-ui/vanilla/metacode.config.example.json) → [`todo-ui/mcp/ui/todo.ui-catalog.json`](todo-ui/mcp/ui/todo.ui-catalog.json). Same rules as OpenAPI: copy the example to `metacode.config.json`; generate does not read the example; missing key writes nothing; parent directory must exist. UI tools: [`todo-ui/mcp/todo-ui.mcp`](todo-ui/mcp/todo-ui.mcp). Specs: [`todo-ui/specs/`](todo-ui/specs/).
- Preview host (`preview.html` + `previewMain.ts`) stays handwritten: it wires this app’s store, `history: false`, catalog tabs, and bootstrap. Generate writes `preview.ts` / `view.ts`. App and preview load `styles.css`. Route commands run, `setRoute` skips `pushState`, address stays `/preview.html`. The journal pane lists commands and `failed` records. Click a row to show that record’s bag as JSON.

### `.api` (HTTP)

Header order: `import`, `base`, then `info`, then operations. Methods: `GET` | `POST` | `PUT` | `PATCH` | `DELETE`. Path templates use `{name}` and `params { path name }`.

```text
import todo
base "/api"
```

Output paths live in a local `metacode.config.json` on the API project. That file is gitignored. Copy [`todo-api/app/metacode.config.example.json`](todo-api/app/metacode.config.example.json) to `metacode.config.json` and adapt the paths. Generate reads only `metacode.config.json`; the example file is unused. Missing file or key generates nothing for that artefact. Paths are relative to the project root. The parent directory of each configured path must already exist — generate does not create sibling module folders.

```json
{
    "openapi": "../mcp/openapi/todo.openapi.yaml",
    "client": "../../todo-ui/vanilla/src/http/productClient.ts",
    "devMcpCatalog": {
        "pathPrefix": "/dev/execute",
        "modules": ["todo"],
        "out": "../mcp-dev/src/todo/generated/adapters/mcp/catalog.json"
    }
}
```

- Generate always writes the HTTP router from `.api` + mapped `.mcode` (into the API project).
- `openapi` and `client` are optional. Generate writes OpenAPI / Fetch-Client only when those keys are set. The client path must sit in a **browser** project (`tsconfig` `lib` includes `DOM`).
- Same rule for `devMcpCatalog`.
- Client methods: `{module}{Op}` (`todoGetAllTodos`). Types come from the mapped `.mcode`.
- FE-`gateways { }` stay UI ports; they are not generated from `.api`.
- API, UI, and MCP packages stay self-contained. Checking out MCP without wiring the API config does not generate OpenAPI into MCP; commit or copy the YAML, or set `openapi`.

| Concern         | API modules (`todo` + `logging`) | FE modules (`commons` / `categories` / `todos`) |
| --------------- | -------------------------------- | ----------------------------------------------- |
| Source of truth | DB via lookups/effects           | Store via lookups/queries; local UX via effects |
| Follow-ups      | mostly `spawn` (same + cross)    | mostly `call` (same + cross)                    |
| Outcomes        | often one `success`              | many small UX outcomes                          |

---

## Checklist when writing `.mcode`

1. Types first (shared DTOs).
2. Declare lookups / effects / gateways before using them.
3. Put I/O in `gateways`, state changes in `effects`, reads in `lookups`.
4. Command: steps then at least one `on`; query: steps + return type, no `on`.
5. Use `[]` for `call` / `spawn`; bare name for `ensure`. Optional `catch { … }` after the `on` blocks.
6. Name outcomes (`on …`); with ≥2, `resolveOutcome` returns those strings.
7. Generate → fill new `*Functions` stubs → implement or extend adapters.
8. If the FE calls Product HTTP: set `client` in `metacode.config.json` to a path in the browser project (parent dir must exist), generate, then map client methods in the gateway adapter.
