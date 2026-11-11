import { DomainError } from '../generated/utils/domainError.js';
import { dispatch } from '../generated/todoClient/dispatch.js';
import { BAG_VERSION } from '../generated/todoClient/todoClientTypes.js';
import { createAppDeps } from './deps.js';

const WS_PATH = '/__metacode_dev_execute';

type ExecuteMessage = {
    type: 'execute';
    requestId: string;
    op: string;
    bag: Record<string, unknown>;
};

function simulationFromEnv(): boolean {
    return import.meta.env.VITE_METACODE_SIMULATION === '1';
}

function fillBagDefaults(
    bag: Record<string, unknown>,
    deps: ReturnType<typeof createAppDeps>
): Record<string, unknown> {
    const next = { ...bag };
    if (typeof next.id !== 'string') {
        next.id = deps.uuid();
    }
    if (typeof next.timestamp !== 'string') {
        next.timestamp = deps.now();
    }
    if (typeof next.bagVersion !== 'string') {
        next.bagVersion = BAG_VERSION;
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
    const bag = fillBagDefaults(message.bag, deps);

    try {
        const result = await dispatch(message.op, bag, deps);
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
