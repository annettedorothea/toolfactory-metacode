import { Hono } from 'hono';
import type { Context } from 'hono';
import { DomainError } from '../../generated/utils/domainError.js';
import { clearDone } from '../../generated/todo/commands/clearDone.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { deleteCategory } from '../../generated/todo/commands/deleteCategory.js';
import { deleteTodo } from '../../generated/todo/commands/deleteTodo.js';
import { dispatch } from '../../generated/todo/dispatch.js';
import { getAllCategories } from '../../generated/todo/queries/getAllCategories.js';
import { getAllTodos } from '../../generated/todo/queries/getAllTodos.js';
import { BAG_VERSION } from '../../generated/todo/todoTypes.js';
import { toggleAll } from '../../generated/todo/commands/toggleAll.js';
import { toggleTodo } from '../../generated/todo/commands/toggleTodo.js';
import { updateCategory } from '../../generated/todo/commands/updateCategory.js';
import { updateTodo } from '../../generated/todo/commands/updateTodo.js';
import { openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';

export type TodoApp = {
    app: Hono;
    sqlite: TodoSqlite;
};

export type TodoAppOptions = {
    enableDevExecute?: boolean;
};

function emptyOk(): Response {
    return new Response(null, { status: 200 });
}

function callIdOptions(c: Context): { id?: string } {
    const uuid = c.req.query('uuid');
    return typeof uuid === 'string' && uuid.length > 0 ? { id: uuid } : {};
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
    const app = new Hono();
    app.use('*', async (c, next) => {
        await next();
        c.header('Access-Control-Allow-Origin', '*');
        c.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
        c.header('Access-Control-Allow-Headers', 'content-type');
    });
    app.options('*', (c) => c.body(null, 204));
    const deps = {
        lookups: sqlite.lookups,
        effects: sqlite.effects,
        gateways: sqlite.gateways,
        journal: sqlite.journal,
        transaction: sqlite.transaction,
        uuid: sqlite.uuid,
        now: sqlite.now
    };

    app.onError((err, c) => {
        if (err instanceof DomainError) {
            const status = err.kind === 'conflict' ? 409 : 400;
            return c.text(err.message, status);
        }
        console.error(err);
        return c.text('Internal Server Error', 500);
    });

    if (options.enableDevExecute) {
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
                const result = await dispatch(op, bag, deps);
                return c.json(result ?? null);
            } catch (err) {
                if (err instanceof Error && err.message.startsWith('No dispatch handler')) {
                    return c.text(err.message, 404);
                }
                throw err;
            }
        });
    }

    app.get('/api/categories', async (c) => {
        const result = await getAllCategories({
            lookups: deps.lookups,
            gateways: deps.gateways,
            journal: deps.journal,
            uuid: deps.uuid,
            now: deps.now
        });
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
        const result = await createCategory(name, deps, callIdOptions(c));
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
        const result = await updateCategory(categoryId, name, deps, callIdOptions(c));
        return c.json(result);
    });

    app.delete('/api/category/delete', async (c) => {
        const categoryId = c.req.query('categoryId');
        if (typeof categoryId !== 'string' || categoryId.length === 0) {
            return c.text('payload must not be null', 400);
        }
        await deleteCategory(categoryId, deps, callIdOptions(c));
        return emptyOk();
    });

    app.post('/api/todos/create', async (c) => {
        const parsed = await readJsonBody<{
            description?: string;
            categoryId?: string;
            dueDate?: string | null;
        }>(c);
        if (!parsed.ok) {
            return parsed.response;
        }
        const { description, categoryId, dueDate } = parsed.body;
        if (typeof description !== 'string' || typeof categoryId !== 'string') {
            return c.text('payload must not be null', 400);
        }
        const due = typeof dueDate === 'string' && dueDate.length > 0 ? dueDate : undefined;
        const result = await createTodo(description, categoryId, due, deps, callIdOptions(c));
        return c.json(result);
    });

    app.get('/api/todos/all', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        if (!(await sqlite.lookups.hasCategory(categoryId))) {
            return c.json({ todoList: null });
        }
        const result = await getAllTodos(categoryId, {
            lookups: deps.lookups,
            gateways: deps.gateways,
            journal: deps.journal,
            uuid: deps.uuid,
            now: deps.now
        });
        return c.json({ todoList: result.todoList });
    });

    app.put('/api/todos/toggle', async (c) => {
        const id = c.req.query('id');
        if (typeof id !== 'string' || id.length === 0) {
            return c.text('payload must not be null', 400);
        }
        const result = await toggleTodo(id, deps);
        return c.json(result);
    });

    app.put('/api/todos/toggle-all', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        await toggleAll(categoryId, deps);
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
        await updateTodo(id, description, due, deps);
        return emptyOk();
    });

    app.delete('/api/todos/delete', async (c) => {
        const id = c.req.query('id');
        if (typeof id !== 'string' || id.length === 0) {
            return c.text('payload must not be null', 400);
        }
        await deleteTodo(id, deps);
        return emptyOk();
    });

    app.delete('/api/todos/clear-done', async (c) => {
        const categoryId = c.req.query('categoryId') ?? '';
        await clearDone(categoryId, deps);
        return emptyOk();
    });

    return { app, sqlite };
}
