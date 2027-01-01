import http from 'node:http';
import { DomainError } from '../../generated/utils/domainError.js';
import type { LoggingDispatchDeps } from '../../generated/logging/dispatch.js';
import { createLoggingApi, type LoggingModules } from '../../generated/logging/loggingApi.js';
import { dispatch, type TodoDispatchDeps } from '../../generated/todo/dispatch.js';
import { createTodoApi, type TodoModules } from '../../generated/todo/todoApi.js';
import { BAG_VERSION } from '../../generated/todo/todoTypes.js';
import { mintPortalToken } from '../auth/jwt.js';
import { createLoggingEffects } from '../logging/effects.js';
import { DEFAULT_CATEGORY_ID, openTodoDb, type TodoSqlite } from '../sqlite/todoDb.js';
import { header, readJsonBody, sendEmpty, sendJson, sendText } from './httpKit.js';
import { handleProductHttp } from '../../generated/http/productHttp.js';

export const DEV_CREDENTIAL = 'todo-dev';

export type TodoApp = {
    app: http.RequestListener;
    sqlite: TodoSqlite;
};

export type TodoAppOptions = {
    enableDevExecute?: boolean;
    dbPath?: string;
};

function domainStatus(err: DomainError): number {
    if (err.kind === 'conflict') {
        return 409;
    }
    if (err.kind === 'unauthenticated') {
        return 401;
    }
    if (err.kind === 'denied') {
        return 403;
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
                        productMcp: 'todo-api',
                        modes: {
                            devExecute: {
                                active: enableDevExecute,
                                mcp: 'todo-api-dev',
                                meaning:
                                    'POST /dev/execute/todo/<op> is enabled for the API Dev MCP (todo-api-dev). Optional gateway stubs in the body; POST /dev/execute/todo/reset restores the clean demo DB; Product /api stays available for todo-api.'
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
                        if (bag.credential === DEV_CREDENTIAL) {
                            bag.credential = mintPortalToken('admin', 'admin');
                        }
                        if (op === 'reset') {
                            await sqlite.reset();
                            const categories = await sqlite.lookups.allCategories();
                            const todoList =
                                await sqlite.lookups.itemsByCategory(DEFAULT_CATEGORY_ID);
                            sendJson(res, 200, { ok: true, categories, todoList });
                            return;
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

                if (
                    await handleProductHttp({
                        apis: { todo },
                        req,
                        res,
                        url,
                        method,
                        pathname
                    })
                ) {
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
