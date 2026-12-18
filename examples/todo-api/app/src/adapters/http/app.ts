import http from 'node:http';
import { DomainError } from '../../generated/utils/domainError.js';
import type { LoggingDispatchDeps } from '../../generated/logging/dispatch.js';
import { createLoggingApi, type LoggingModules } from '../../generated/logging/loggingApi.js';
import { dispatch, type TodoDispatchDeps } from '../../generated/todo/dispatch.js';
import { createTodoApi, type TodoModules } from '../../generated/todo/todoApi.js';
import { BAG_VERSION } from '../../generated/todo/todoTypes.js';
import { createLoggingEffects } from '../logging/effects.js';
import { openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';

export type TodoApp = {
    app: http.RequestListener;
    sqlite: TodoSqlite;
};

export type TodoAppOptions = {
    enableDevExecute?: boolean;
    dbPath?: string;
};

function corsHeaders(): Record<string, string> {
    return {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'content-type, x-api-key, authorization'
    };
}

function sendText(res: http.ServerResponse, status: number, text: string): void {
    res.writeHead(status, {
        ...corsHeaders(),
        'content-type': 'text/plain; charset=utf-8'
    });
    res.end(text);
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, {
        ...corsHeaders(),
        'content-type': 'application/json; charset=utf-8'
    });
    res.end(JSON.stringify(body));
}

function sendEmpty(res: http.ServerResponse, status = 200): void {
    res.writeHead(status, corsHeaders());
    res.end();
}

function header(req: http.IncomingMessage, name: string): string | undefined {
    const value = req.headers[name];
    if (typeof value === 'string') {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === 'string') {
        return value[0];
    }
    return undefined;
}

function callOptions(url: URL, req: http.IncomingMessage): { id?: string; credential?: string } {
    const options: { id?: string; credential?: string } = {};
    const uuid = url.searchParams.get('uuid');
    if (typeof uuid === 'string' && uuid.length > 0) {
        options.id = uuid;
    }
    const apiKey = header(req, 'x-api-key')?.trim();
    if (typeof apiKey === 'string' && apiKey.length > 0) {
        options.credential = apiKey;
    } else {
        const authorization = header(req, 'authorization');
        const bearer =
            typeof authorization === 'string' ? /^Bearer\s+(.+)$/i.exec(authorization) : null;
        if (bearer?.[1]) {
            options.credential = bearer[1].trim();
        }
    }
    return options;
}

async function readRawBody(req: http.IncomingMessage): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    return Buffer.concat(chunks);
}

async function readJsonBody<T extends object>(
    req: http.IncomingMessage,
    res: http.ServerResponse
): Promise<{ ok: true; body: T } | { ok: false }> {
    let body: unknown;
    try {
        const raw = await readRawBody(req);
        body = raw.length === 0 ? undefined : JSON.parse(raw.toString('utf8'));
    } catch {
        sendText(res, 400, 'invalid JSON');
        return { ok: false };
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        sendText(res, 400, 'payload must not be null');
        return { ok: false };
    }
    return { ok: true, body: body as T };
}

function domainStatus(err: DomainError): number {
    if (err.kind === 'conflict') {
        return 409;
    }
    if (err.kind === 'unauthenticated') {
        return 401;
    }
    return 400;
}

export function createTodoApp(
    sqlite: TodoSqlite = openTodoDb(),
    options: TodoAppOptions = {}
): TodoApp {
    const enableDevExecute = options.enableDevExecute === true;
    const dbPath = options.dbPath ?? process.env.TODO_DB ?? ':memory:';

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
        devExecute: false,
        modules: modules as unknown as LoggingModules
    };
    modules.logging = createLoggingApi(loggingDeps);
    const todo = deps.modules.todo;

    const handle: http.RequestListener = (req, res) => {
        void (async () => {
            try {
                const method = req.method ?? 'GET';
                const host = header(req, 'host') ?? '127.0.0.1';
                const url = new URL(req.url ?? '/', `http://${host}`);
                const pathname = url.pathname;

                if (method === 'OPTIONS') {
                    sendEmpty(res, 204);
                    return;
                }

                if (method === 'GET' && pathname === '/api') {
                    sendJson(res, 200, {
                        ok: true,
                        devExecute: enableDevExecute,
                        db: dbPath === ':memory:' ? 'memory' : 'file',
                        dbPath,
                        productMcp: 'todomcp',
                        modes: {
                            devExecute: {
                                active: enableDevExecute,
                                mcp: 'todomcp-dev',
                                meaning:
                                    'POST /dev/execute/todo/<op> is enabled for the API Dev MCP (todomcp-dev). Optional gateway stubs in the body; Product /api stays available for todomcp.'
                            }
                        }
                    });
                    return;
                }

                if (enableDevExecute && method === 'POST') {
                    const match = /^\/dev\/execute\/([^/]+)\/([^/]+)$/.exec(pathname);
                    if (match) {
                        const moduleName = match[1];
                        const op = match[2];
                        if (moduleName !== 'todo') {
                            sendText(res, 404, 'unknown module');
                            return;
                        }
                        const parsed = await readJsonBody<Record<string, unknown>>(req, res);
                        if (!parsed.ok) {
                            return;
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
                            sendJson(res, 200, result ?? null);
                        } catch (err) {
                            if (
                                err instanceof Error &&
                                err.message.startsWith('No dispatch handler')
                            ) {
                                sendText(res, 404, err.message);
                                return;
                            }
                            throw err;
                        }
                        return;
                    }
                }

                if (method === 'GET' && pathname === '/api/categories') {
                    const result = await todo.getAllCategories({});
                    sendJson(res, 200, { categories: result.categories });
                    return;
                }

                if (method === 'POST' && pathname === '/api/category/create') {
                    const parsed = await readJsonBody<{ name?: string }>(req, res);
                    if (!parsed.ok) {
                        return;
                    }
                    const { name } = parsed.body;
                    if (typeof name !== 'string' || name.length === 0) {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    const result = await todo.createCategory({ name }, callOptions(url, req));
                    sendJson(res, 200, result);
                    return;
                }

                if (method === 'PUT' && pathname === '/api/category/update') {
                    const parsed = await readJsonBody<{ categoryId?: string; name?: string }>(
                        req,
                        res
                    );
                    if (!parsed.ok) {
                        return;
                    }
                    const { categoryId, name } = parsed.body;
                    if (
                        typeof categoryId !== 'string' ||
                        typeof name !== 'string' ||
                        name.length === 0
                    ) {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    const result = await todo.updateCategory(
                        { categoryId, name },
                        callOptions(url, req)
                    );
                    sendJson(res, 200, result);
                    return;
                }

                if (method === 'DELETE' && pathname === '/api/category/delete') {
                    const categoryId = url.searchParams.get('categoryId');
                    if (typeof categoryId !== 'string' || categoryId.length === 0) {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    await todo.deleteCategory({ categoryId }, callOptions(url, req));
                    sendEmpty(res);
                    return;
                }

                if (method === 'POST' && pathname === '/api/todos/create') {
                    const parsed = await readJsonBody<{
                        description?: string;
                        categoryId?: string;
                        dueDate?: string | null;
                        assignee?: string | null;
                    }>(req, res);
                    if (!parsed.ok) {
                        return;
                    }
                    const { description, categoryId, dueDate, assignee } = parsed.body;
                    if (typeof description !== 'string' || typeof categoryId !== 'string') {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    const due =
                        typeof dueDate === 'string' && dueDate.length > 0 ? dueDate : undefined;
                    const who =
                        typeof assignee === 'string' && assignee.length > 0 ? assignee : undefined;
                    const result = await todo.createTodo(
                        { description, categoryId, dueDate: due, assignee: who },
                        callOptions(url, req)
                    );
                    sendJson(res, 200, result);
                    return;
                }

                if (method === 'GET' && pathname === '/api/users/names') {
                    const result = await todo.getUserNames({});
                    sendJson(res, 200, result);
                    return;
                }

                if (method === 'GET' && pathname === '/api/todos/all') {
                    const categoryId = url.searchParams.get('categoryId') ?? '';
                    if (!(await sqlite.lookups.hasCategory(categoryId))) {
                        sendJson(res, 200, { todoList: null });
                        return;
                    }
                    const result = await todo.getAllTodos({ categoryId });
                    sendJson(res, 200, { todoList: result.todoList });
                    return;
                }

                if (method === 'PUT' && pathname === '/api/todos/toggle') {
                    const id = url.searchParams.get('id');
                    if (typeof id !== 'string' || id.length === 0) {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    const result = await todo.toggleTodo({ todoId: id });
                    sendJson(res, 200, result);
                    return;
                }

                if (method === 'PUT' && pathname === '/api/todos/toggle-all') {
                    const categoryId = url.searchParams.get('categoryId') ?? '';
                    await todo.toggleAll({ categoryId });
                    sendEmpty(res);
                    return;
                }

                if (method === 'PUT' && pathname === '/api/todos/update') {
                    const parsed = await readJsonBody<{
                        id?: string;
                        description?: string;
                        dueDate?: string | null;
                    }>(req, res);
                    if (!parsed.ok) {
                        return;
                    }
                    const { id, description, dueDate } = parsed.body;
                    if (typeof id !== 'string' || typeof description !== 'string') {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    const due = !Object.prototype.hasOwnProperty.call(parsed.body, 'dueDate')
                        ? undefined
                        : typeof dueDate === 'string' && dueDate.length > 0
                          ? dueDate
                          : '';
                    await todo.updateTodo({ todoId: id, description, dueDate: due });
                    sendEmpty(res);
                    return;
                }

                if (method === 'DELETE' && pathname === '/api/todos/delete') {
                    const id = url.searchParams.get('id');
                    if (typeof id !== 'string' || id.length === 0) {
                        sendText(res, 400, 'payload must not be null');
                        return;
                    }
                    await todo.deleteTodo({ todoId: id });
                    sendEmpty(res);
                    return;
                }

                if (method === 'DELETE' && pathname === '/api/todos/clear-done') {
                    const categoryId = url.searchParams.get('categoryId') ?? '';
                    await todo.clearDone({ categoryId });
                    sendEmpty(res);
                    return;
                }

                sendText(res, 404, 'Not Found');
            } catch (err) {
                if (err instanceof DomainError) {
                    sendText(res, domainStatus(err), err.message);
                    return;
                }
                console.error(err);
                sendText(res, 500, 'Internal Server Error');
            }
        })();
    };

    return { app: handle, sqlite };
}
