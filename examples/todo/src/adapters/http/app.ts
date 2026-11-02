import { Hono } from 'hono';
import { DomainError } from '../../generated/utils/domainError.js';
import { clearDone } from '../../generated/todo/commands/clearDone.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { deleteTodo } from '../../generated/todo/commands/deleteTodo.js';
import { getAllTodos } from '../../generated/todo/queries/getAllTodos.js';
import { toggleAll } from '../../generated/todo/commands/toggleAll.js';
import { toggleTodo } from '../../generated/todo/commands/toggleTodo.js';
import { updateTodo } from '../../generated/todo/commands/updateTodo.js';
import { openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';

export type TodoApp = {
    app: Hono;
    sqlite: TodoSqlite;
};

function emptyOk(): Response {
    return new Response(null, { status: 200 });
}

export function createTodoApp(sqlite: TodoSqlite = openTodoDb()): TodoApp {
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
            return c.text(err.message, 400);
        }
        const message = err instanceof Error ? err.message : 'Internal Server Error';
        return c.text(message, 500);
    });

    app.post('/api/category/create', async (c) => {
        const body = await c.req.json<{ categoryId?: string }>();
        if (typeof body.categoryId !== 'string' || body.categoryId.length === 0) {
            return c.text('payload must not be null', 400);
        }
        const result = await createCategory(body.categoryId, deps);
        return c.json(result);
    });

    app.post('/api/todos/create', async (c) => {
        const body = await c.req.json<{ description?: string; categoryId?: string }>();
        if (typeof body.description !== 'string' || typeof body.categoryId !== 'string') {
            return c.text('payload must not be null', 400);
        }
        const uuid = c.req.query('uuid');
        const requestedId = typeof uuid === 'string' && uuid.length > 0 ? uuid : undefined;
        const result = await createTodo(body.description, body.categoryId, requestedId, deps);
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
        const body = await c.req.json<{ id?: string; description?: string }>();
        if (typeof body.id !== 'string' || typeof body.description !== 'string') {
            return c.text('payload must not be null', 400);
        }
        await updateTodo(body.id, body.description, deps);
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
