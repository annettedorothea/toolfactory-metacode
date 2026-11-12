import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import type { Plugin, ViteDevServer } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';

export const DEV_EXECUTE_WS_PATH = '/__metacode_dev_execute';

const MODULES = new Set(['commons', 'categories', 'todos']);

const TIMEOUT_MS = 30_000;

type Pending = {
    resolve: (value: ClientResult) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
};

type ClientResult = { ok: true; result: unknown } | { ok: false; status: number; message: string };

type BridgeMessage =
    | { type: 'hello' }
    | {
          type: 'execute';
          requestId: string;
          module: string;
          op: string;
          bag: Record<string, unknown>;
      }
    | {
          type: 'result';
          requestId: string;
          ok: true;
          result: unknown;
      }
    | {
          type: 'result';
          requestId: string;
          ok: false;
          status: number;
          message: string;
      };

function readJsonBody(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (raw.length === 0) {
                resolve({});
                return;
            }
            try {
                resolve(JSON.parse(raw));
            } catch {
                reject(new Error('invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

function sendText(res: ServerResponse, status: number, body: string) {
    res.statusCode = status;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.end(body);
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
}

function isOpen(ws: WebSocket | null): ws is WebSocket {
    return ws !== null && ws.readyState === ws.OPEN;
}

function parseMessage(raw: WebSocket.RawData): BridgeMessage | null {
    try {
        const data = JSON.parse(String(raw)) as BridgeMessage;
        if (!data || typeof data !== 'object' || typeof data.type !== 'string') {
            return null;
        }
        return data;
    } catch {
        return null;
    }
}

export function metacodeDevExecutePlugin(): Plugin {
    return {
        name: 'metacode-dev-execute',
        configureServer(server: ViteDevServer) {
            let activeClient: WebSocket | null = null;
            const pending = new Map<string, Pending>();
            let requestSeq = 0;
            const wss = new WebSocketServer({ noServer: true });

            const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
                const pathOnly = (req.url ?? '').split('?')[0] ?? '';
                if (pathOnly !== DEV_EXECUTE_WS_PATH) {
                    return;
                }
                wss.handleUpgrade(req, socket, head, (ws) => {
                    wss.emit('connection', ws, req);
                });
            };

            server.httpServer?.on('upgrade', onUpgrade);

            wss.on('connection', (ws) => {
                activeClient = ws;

                ws.on('message', (raw) => {
                    const msg = parseMessage(raw);
                    if (!msg) {
                        return;
                    }
                    if (msg.type === 'hello') {
                        activeClient = ws;
                        return;
                    }
                    if (msg.type !== 'result') {
                        return;
                    }
                    const entry = pending.get(msg.requestId);
                    if (!entry) {
                        return;
                    }
                    clearTimeout(entry.timer);
                    pending.delete(msg.requestId);
                    if (msg.ok) {
                        entry.resolve({ ok: true, result: msg.result ?? null });
                    } else {
                        entry.resolve({
                            ok: false,
                            status: msg.status,
                            message: msg.message
                        });
                    }
                });

                ws.on('close', () => {
                    if (activeClient === ws) {
                        activeClient = null;
                    }
                });
            });

            server.middlewares.use(async (req, res, next) => {
                if (req.method !== 'POST' || !req.url) {
                    next();
                    return;
                }
                const pathOnly = req.url.split('?')[0] ?? '';
                const match = /^\/dev\/execute\/([^/]+)\/([^/]+)\/?$/.exec(pathOnly);
                if (!match) {
                    next();
                    return;
                }

                const moduleName = decodeURIComponent(match[1] ?? '');
                const op = decodeURIComponent(match[2] ?? '');
                if (!MODULES.has(moduleName)) {
                    sendText(res, 404, 'unknown module');
                    return;
                }

                let body: unknown;
                try {
                    body = await readJsonBody(req);
                } catch {
                    sendText(res, 400, 'invalid JSON');
                    return;
                }
                if (body === null || typeof body !== 'object' || Array.isArray(body)) {
                    sendText(res, 400, 'payload must not be null');
                    return;
                }

                if (!isOpen(activeClient)) {
                    activeClient = null;
                    sendText(res, 503, 'no browser client connected');
                    return;
                }

                const requestId = `fe-dev-${++requestSeq}`;
                const message: BridgeMessage = {
                    type: 'execute',
                    requestId,
                    module: moduleName,
                    op,
                    bag: body as Record<string, unknown>
                };

                const resultPromise = new Promise<ClientResult>((resolve, reject) => {
                    const timer = setTimeout(() => {
                        pending.delete(requestId);
                        reject(new Error('browser execute timed out'));
                    }, TIMEOUT_MS);
                    pending.set(requestId, { resolve, reject, timer });
                });

                try {
                    activeClient.send(JSON.stringify(message));
                    const outcome = await resultPromise;
                    if (outcome.ok) {
                        sendJson(res, 200, outcome.result);
                    } else {
                        sendText(res, outcome.status, outcome.message);
                    }
                } catch (err) {
                    const messageText =
                        err instanceof Error ? err.message : 'Internal Server Error';
                    if (messageText.includes('timed out')) {
                        activeClient = null;
                        sendText(res, 504, messageText);
                    } else {
                        sendText(res, 500, messageText);
                    }
                }
            });
        }
    };
}
