import { Hono } from 'hono';
import type { Context } from 'hono';
import { DomainError } from '../../generated/utils/domainError.js';
import type { LoggingDispatchDeps } from '../../generated/logging/dispatch.js';
import { createLoggingApi, type LoggingModules } from '../../generated/logging/loggingApi.js';
import { dispatch, type TodoDispatchDeps } from '../../generated/todo/dispatch.js';
import { createTodoApi, type TodoModules } from '../../generated/todo/todoApi.js';
import { BAG_VERSION } from '../../generated/todo/todoTypes.js';
import { createLoggingEffects } from '../logging/effects.js';
import { openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';

export type TodoApp = {
    app: Hono;
    sqlite: TodoSqlite;
};

export type TodoAppOptions = {
    enableDevExecute?: boolean;
    dbPath?: string;
};

function emptyOk(): Response {
    return new Response(null, { status: 200 });
}

function callOptions(c: Context): { id?: string; credential?: string } {
    const options: { id?: string; credential?: string } = {};
    const uuid = c.req.query('uuid');
    if (typeof uuid === 'string' && uuid.length > 0) {
        options.id = uuid;
    }
    const apiKey = c.req.header('x-api-key')?.trim();
    if (typeof apiKey === 'string' && apiKey.length > 0) {
        options.credential = apiKey;
    } else {
        const authorization = c.req.header('authorization');
        const bearer =
            typeof authorization === 'string' ? /^Bearer\s+(.+)$/i.exec(authorization) : null;
        if (bearer?.[1]) {
            options.credential = bearer[1].trim();
        }
    }
    return options;
}

async function readJsonBody<T extends object>(
    c: Context
): Promise<{ ok: true; body: T } | { ok: false; response: Response }> {
    let body: unknown;
    try {
        body = await c.req.json();
    } catch {
        return { ok: false, response: c.text('invalid JSON', 400) };
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        return { ok: false, response: c.text('payload must not be null', 400) };
    }
    return { ok: true, body: body as T };
}

export function createTodoApp(
    sqlite: TodoSqlite = openTodoDb(),
    options: TodoAppOptions = {}
): TodoApp {
    const enableDevExecute = options.enableDevExecute === true;
    const dbPath = options.dbPath ?? process.env.TODO_DB ?? ':memory:';
    const simulation = process.env.METACODE_SIMULATION === '1';
    const app = new Hono();
    app.use('*', async (c, next) => {
        await next();
        c.header('Access-Control-Allow-Origin', '*');
        c.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
        c.header('Access-Control-Allow-Headers', 'content-type, x-api-key, authorization');
    });
    app.options('*', (c) => c.body(null, 204));

    const modules = {} as TodoModules;
    const deps: TodoDispatchDeps = {
        lookups: sqlite.lookups,
        effects: sqlite.effects,
        gateways: sqlite.gateways,
        journal: sqlite.journal,
        spawn: sqlite.spawn,
        transaction: sqlite.transaction,
        uuid: sqlite.uuid,
        now: sqlite.now,
        simulation,
        devExecute: false,
        modules
    };
    modules.todo = createTodoApi(deps);
    const loggingDeps: LoggingDispatchDeps = {
        lookups: {},
        effects: createLoggingEffects(),
        gateways: {},
        journal: sqlite.journal,
        spawn: sqlite.spawn,
        transaction: sqlite.transaction,
        uuid: sqlite.uuid,
        now: sqlite.now,
        simulation,
        devExecute: false,
        modules: modules as unknown as LoggingModules
    };
    modules.logging = createLoggingApi(loggingDeps);
    const todo = deps.modules.todo;

    app.onError((err, c) => {
        if (err instanceof DomainError) {
            const status =
                err.kind === 'conflict' ? 409 : err.kind === 'unauthenticated' ? 401 : 400;
            return c.text(err.message, status);
        }
        console.error(err);
        return c.text('Internal Server Error', 500);
    });

    app.get('/api', (c) =>
        c.json({
            ok: true,
            simulation,
            devExecute: enableDevExecute,
            db: dbPath === ':memory:' ? 'memory' : 'file',
            dbPath,
            productMcp: 'todomcp',
            modes: {
                devExecute: {
                    active: enableDevExecute,
                    mcp: 'todomcp-dev',
                    meaning:
                        'POST /dev/execute/todo/<op> is enabled for the API Dev MCP (todomcp-dev). Product /api stays available for todomcp.'
                },
                simulation: {
                    active: simulation,
                    mcp: 'todomcp-sim',
                    meaning:
                        'METACODE_SIMULATION=1 — use API Sim MCP (todomcp-sim); gateway stubs belong in tool args where the catalog requires them.'
                }
            }
        })
    );

    if (enableDevExecute) {
        app.post('/dev/execute/:module/:op', async (c) => {
            const moduleName = c.req.param('module');
            const op = c.req.param('op');
            if (moduleName !== 'todo') {
                return c.text('unknown module', 404);
            }
            const parsed = await readJsonBody<Record<string, unknown>>(c);
            if (!parsed.ok) {
                return parsed.response;
            }
            const bag: Record<string, unknown> = { ...parsed.body };
            if (typeof bag.id !== 'string') {
                bag.id = deps.uuid();
            }
            if (typeof bag.timestamp !== 'string') {
                bag.timestamp = deps.now();
            }
            if (typeof bag.bagVersion !== 'string') {
                bag.bagVersion = BAG_VERSION;
            }
            try {
                const result = await dispatch(op, bag, { ...deps, devExecute: true });
                return c.json(result ?? null);
            } catch (err) {
                if (err instanceof Error && err.message.startsWith('No dispatch handler')) {
                    return c.text(err.message, 404);
                }
                throw err;
            }
        });
    }

    const productQueries: Record<
        string,
        (body: Record<string, unknown>, c: Context) => Promise<unknown> | Response
    > = {
        getAllTodos: (body, c) =>
            typeof body.categoryId === 'string'
                ? todo.getAllTodos({ categoryId: body.categoryId }, callOptions(c))
                : c.text('categoryId must be a string', 400),
        getAllCategories: (_body, c) => todo.getAllCategories({}, callOptions(c)),
        getUserNames: (_body, c) => todo.getUserNames({}, callOptions(c))
    };

    app.post('/execute/todo/:op', async (c) => {
        const query = productQueries[c.req.param('op')];
        if (!query) {
            return c.text('unknown query', 404);
        }
        const parsed =
            (await c.req.text()) === ''
                ? { ok: true as const, body: {} }
                : await readJsonBody<Record<string, unknown>>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const result = await query(parsed.body, c);
        return result instanceof Response ? result : c.json(result);
    });

    app.get('/api/categories', async (c) => {
        const result = await todo.getAllCategories({});
        return c.json({ categories: result.categories });
    });

    app.post('/api/category/create', async (c) => {
        const parsed = await readJsonBody<{ name?: string }>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const { name } = parsed.body;
        if (typeof name !== 'string' || name.length === 0) {
            return c.text('payload must not be null', 400);
        }
        const result = await todo.createCategory({ name }, callOptions(c));
        return c.json(result);
    });

    app.put('/api/category/update', async (c) => {
        const parsed = await readJsonBody<{ categoryId?: string; name?: string }>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const { categoryId, name } = parsed.body;
        if (typeof categoryId !== 'string' || typeof name !== 'string' || name.length === 0) {
            return c.text('payload must not be null', 400);
        }
        const result = await todo.updateCategory({ categoryId, name }, callOptions(c));
        return c.json(result);
    });

    app.delete('/api/category/delete', async (c) => {
        const categoryId = c.req.query('categoryId');
        if (typeof categoryId !== 'string' || categoryId.length === 0) {
            return c.text('payload must not be null', 400);
        }
        await todo.deleteCategory({ categoryId }, callOptions(c));
        return emptyOk();
    });

    app.post('/api/todos/create', async (c) => {
        const parsed = await readJsonBody<{
            description?: string;
            categoryId?: string;
            dueDate?: string | null;
            assignee?: string | null;
        }>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const { description, categoryId, dueDate, assignee } = parsed.body;
        if (typeof description !== 'string' || typeof categoryId !== 'string') {
            return c.text('payload must not be null', 400);
        }
        const due = typeof dueDate === 'string' && dueDate.length > 0 ? dueDate : undefined;
        const who = typeof assignee === 'string' && assignee.length > 0 ? assignee : undefined;
        const result = await todo.createTodo(
            { description, categoryId, dueDate: due, assignee: who },
            callOptions(c)
        );
        return c.json(result);
    });

    app.get('/api/users/names', async (c) => {
        const result = await todo.getUserNames({});
        return c.json(result);
    });

    app.get('/api/todos/all', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        if (!(await sqlite.lookups.hasCategory(categoryId))) {
            return c.json({ todoList: null });
        }
        const result = await todo.getAllTodos({ categoryId });
        return c.json({ todoList: result.todoList });
    });

    app.put('/api/todos/toggle', async (c) => {
        const id = c.req.query('id');
        if (typeof id !== 'string' || id.length === 0) {
            return c.text('payload must not be null', 400);
        }
        const result = await todo.toggleTodo({ todoId: id });
        return c.json(result);
    });

    app.put('/api/todos/toggle-all', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        await todo.toggleAll({ categoryId });
        return emptyOk();
    });

    app.put('/api/todos/update', async (c) => {
        const parsed = await readJsonBody<{
            id?: string;
            description?: string;
            dueDate?: string | null;
        }>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const { id, description, dueDate } = parsed.body;
        if (typeof id !== 'string' || typeof description !== 'string') {
            return c.text('payload must not be null', 400);
        }
        const due = !Object.prototype.hasOwnProperty.call(parsed.body, 'dueDate')
            ? undefined
            : typeof dueDate === 'string' && dueDate.length > 0
              ? dueDate
              : '';
        await todo.updateTodo({ todoId: id, description, dueDate: due });
        return emptyOk();
    });

    app.delete('/api/todos/delete', async (c) => {
        const id = c.req.query('id');
        if (typeof id !== 'string' || id.length === 0) {
            return c.text('payload must not be null', 400);
        }
        await todo.deleteTodo({ todoId: id });
        return emptyOk();
    });

    app.delete('/api/todos/clear-done', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        await todo.clearDone({ categoryId });
        return emptyOk();
    });

    return { app, sqlite };
}
