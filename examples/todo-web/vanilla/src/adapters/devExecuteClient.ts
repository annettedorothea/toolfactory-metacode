import { DomainError } from '../generated/utils/domainError.js';
import { dispatch as dispatchCategories } from '../generated/categories/dispatch.js';
import { BAG_VERSION as CATEGORIES_BAG_VERSION } from '../generated/categories/categoriesTypes.js';
import { dispatch as dispatchCommons } from '../generated/commons/dispatch.js';
import { BAG_VERSION as COMMONS_BAG_VERSION } from '../generated/commons/commonsTypes.js';
import { dispatch as dispatchTodos } from '../generated/todos/dispatch.js';
import { BAG_VERSION as TODOS_BAG_VERSION } from '../generated/todos/todosTypes.js';
import { createAppDeps, type AppDeps } from './deps.js';

const WS_PATH = '/__metacode_dev_execute';

type ExecuteMessage = {
    type: 'execute';
    requestId: string;
    module: string;
    op: string;
    bag: Record<string, unknown>;
};

function simulationFromEnv(): boolean {
    return import.meta.env.VITE_METACODE_SIMULATION === '1';
}

type ModuleTarget = {
    bagVersion: string;
    run: (op: string, bag: unknown, deps: AppDeps) => Promise<unknown>;
};

const targets: Record<string, ModuleTarget> = {
    commons: {
        bagVersion: COMMONS_BAG_VERSION,
        run: (op, bag, deps) => dispatchCommons(op, bag, deps.commonsDeps)
    },
    categories: {
        bagVersion: CATEGORIES_BAG_VERSION,
        run: (op, bag, deps) => dispatchCategories(op, bag, deps.categoriesDeps)
    },
    todos: {
        bagVersion: TODOS_BAG_VERSION,
        run: (op, bag, deps) => dispatchTodos(op, bag, deps.todosDeps)
    }
};

function fillBagDefaults(
    bag: Record<string, unknown>,
    deps: AppDeps,
    bagVersion: string
): Record<string, unknown> {
    const next = { ...bag };
    if (typeof next.id !== 'string') {
        next.id = deps.commonsDeps.uuid();
    }
    if (typeof next.timestamp !== 'string') {
        next.timestamp = deps.commonsDeps.now();
    }
    if (typeof next.bagVersion !== 'string') {
        next.bagVersion = bagVersion;
    }
    return next;
}

function sendResult(
    socket: WebSocket,
    payload:
        | { type: 'result'; requestId: string; ok: true; result: unknown }
        | {
              type: 'result';
              requestId: string;
              ok: false;
              status: number;
              message: string;
          }
) {
    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(payload));
    }
}

async function runExecute(socket: WebSocket, message: ExecuteMessage): Promise<void> {
    const deps = createAppDeps({
        devExecute: true,
        simulation: simulationFromEnv()
    });
    const target = targets[message.module];
    if (!target) {
        sendResult(socket, {
            type: 'result',
            requestId: message.requestId,
            ok: false,
            status: 404,
            message: `unknown module '${message.module}'`
        });
        return;
    }
    const bag = fillBagDefaults(message.bag, deps, target.bagVersion);

    try {
        const result = await target.run(message.op, bag, deps);
        sendResult(socket, {
            type: 'result',
            requestId: message.requestId,
            ok: true,
            result: result ?? null
        });
    } catch (err) {
        if (err instanceof DomainError) {
            sendResult(socket, {
                type: 'result',
                requestId: message.requestId,
                ok: false,
                status: err.kind === 'conflict' ? 409 : 400,
                message: err.message
            });
            return;
        }
        if (err instanceof Error && err.message.startsWith('No dispatch handler')) {
            sendResult(socket, {
                type: 'result',
                requestId: message.requestId,
                ok: false,
                status: 404,
                message: err.message
            });
            return;
        }
        sendResult(socket, {
            type: 'result',
            requestId: message.requestId,
            ok: false,
            status: 500,
            message: err instanceof Error ? err.message : 'Internal Server Error'
        });
    }
}

function connect(): void {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${protocol}://${window.location.host}${WS_PATH}`);

    socket.addEventListener('open', () => {
        socket.send(JSON.stringify({ type: 'hello' }));
    });

    socket.addEventListener('message', (event) => {
        let data: unknown;
        try {
            data = JSON.parse(String(event.data));
        } catch {
            return;
        }
        if (!data || typeof data !== 'object' || (data as { type?: string }).type !== 'execute') {
            return;
        }
        void runExecute(socket, data as ExecuteMessage);
    });

    socket.addEventListener('close', () => {
        window.setTimeout(connect, 1000);
    });
}

export function startDevExecuteClient(): void {
    if (import.meta.env.VITE_TODO_FE_DEV_EXECUTE !== '1') {
        return;
    }
    connect();
}
