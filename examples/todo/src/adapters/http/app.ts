import { Hono } from 'hono';
import { DomainError } from '../../generated/utils/domainError.js';
import type { DomainErrorKind } from '../../generated/utils/domainError.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { listTodos } from '../../generated/todo/queries/listTodos.js';
import { openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';

const statusByKind: Record<DomainErrorKind, number> = {
    invalid: 400,
    unauthenticated: 401,
    denied: 403,
    missing: 404,
    conflict: 409
};

export type TodoApp = {
    app: Hono;
    sqlite: TodoSqlite;
};

export function createTodoApp(sqlite: TodoSqlite = openTodoDb()): TodoApp {
    const app = new Hono();
    const deps = {
        lookups: sqlite.lookups,
        effects: sqlite.effects,
        gateways: sqlite.gateways,
        journal: sqlite.journal
    };

    app.onError((err, c) => {
        if (err instanceof DomainError) {
            return c.json(
                {
                    kind: err.kind,
                    message: err.message,
                    requestId: err.requestId,
                    timestamp: err.timestamp
                },
                statusByKind[err.kind] as 400 | 401 | 403 | 404 | 409
            );
        }
        return c.json({ message: 'Internal Server Error' }, 500);
    });

    app.post('/categories', async (c) => {
        const body = await c.req.json<{ categoryId?: string; description?: string }>();
        if (typeof body.categoryId !== 'string' || body.categoryId.length === 0) {
            return c.json({ message: 'categoryId required' }, 400);
        }
        if (typeof body.description !== 'string' || body.description.length === 0) {
            return c.json({ message: 'description required' }, 400);
        }
        const result = await createCategory(body.categoryId, body.description, deps);
        return c.json(result, 201);
    });

    app.post('/todos', async (c) => {
        const body = await c.req.json<{ description?: string; categoryId?: string }>();
        if (typeof body.description !== 'string' || body.description.length === 0) {
            return c.json({ message: 'description required' }, 400);
        }
        const categoryId =
            typeof body.categoryId === 'string' && body.categoryId.length > 0
                ? body.categoryId
                : undefined;
        const result = await createTodo(body.description, categoryId, deps);
        return c.json(result, 201);
    });

    app.get('/todos', async (c) => {
        const raw = c.req.query('categoryId');
        const categoryId =
            typeof raw === 'string' && raw.length > 0 ? raw : undefined;
        const result = await listTodos(categoryId, { lookups: deps.lookups });
        return c.json(result);
    });

    return { app, sqlite };
}
