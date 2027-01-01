import http from 'node:http';
import { DomainError } from '../../generated/utils/domainError.js';
import { dispatch, type HealthDispatchDeps } from '../../generated/health/dispatch.js';
import { createHealthApi, type HealthModules } from '../../generated/health/healthApi.js';
import { BAG_VERSION } from '../../generated/health/healthTypes.js';
import { handleProductHttp } from '../../generated/http/productHttp.js';
import { createMemoryJournal } from '../memory.js';
import { createNodeRuntime } from '../runtime.js';
import { header, readJsonBody, sendEmpty, sendJson, sendText } from './httpKit.js';

export type HealthApp = {
    app: http.RequestListener;
};

export function createHealthApp(options: { enableDevExecute?: boolean } = {}): HealthApp {
    const enableDevExecute = options.enableDevExecute === true;
    const runtime = createNodeRuntime();
    const modules = {} as HealthModules;
    const deps: HealthDispatchDeps = {
        lookups: {},
        gateways: {},
        journal: createMemoryJournal(),
        uuid: runtime.uuid,
        now: runtime.now,
        devExecute: false,
        modules
    };
    modules.health = createHealthApi(deps);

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
                        devExecute: enableDevExecute
                    });
                    return;
                }

                if (enableDevExecute && method === 'POST') {
                    const match = /^\/dev\/execute\/([^/]+)\/([^/]+)$/.exec(pathname);
                    if (match) {
                        const moduleName = match[1];
                        const op = match[2];
                        if (moduleName !== 'health') {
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

                if (
                    await handleProductHttp({
                        apis: { health: modules.health },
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
                    sendText(res, 400, err.message);
                    return;
                }
                console.error(err);
                sendText(res, 500, 'Internal Server Error');
            }
        })();
    };

    return { app: handle };
}
