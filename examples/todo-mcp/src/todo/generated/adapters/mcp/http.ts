import { randomUUID } from 'node:crypto';
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import type { AdapterRuntime } from './adapter.js';
import { catalog } from './catalog.js';
import { hasBearerCredential } from './credentials.js';

type Session = { transport: StreamableHTTPServerTransport; server: Server };

const PROTECTED_RESOURCE_PATH = '/.well-known/oauth-protected-resource';
const AUTH_SERVER_PATH = '/.well-known/oauth-authorization-server';
const OPENID_PATH = '/.well-known/openid-configuration';
const LOGIN_PATH = '/oauth/login';

export async function runHttpAdapter(runtime: AdapterRuntime): Promise<void> {
    const { config } = runtime;
    if (config.port === undefined) {
        throw new Error(`--port is required for mode "${config.mode}"`);
    }
    const oauth = config.mode === 'oauth';
    const idpUrl = config.oauthIdpUrl?.replace(/\/+$/, '');
    if (oauth && !idpUrl) {
        throw new Error('--oauth-idp-url is required for mode "oauth"');
    }
    const host = config.host ?? '127.0.0.1';
    const mcpPath = normalizePath(config.mcpPath ?? '/mcp');
    const hasProtectedTools = catalog.some((tool) => tool.access === 'protected');
    const sessions = new Map<string, Session>();

    const httpServer = createServer((req, res) => {
        handle(req, res).catch((err) => {
            console.error(err instanceof Error ? err.message : err);
            if (!res.headersSent) {
                sendJson(res, 500, jsonRpcError(-32603, 'Internal server error'));
            } else {
                res.end();
            }
        });
    });

    async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
        const url = new URL(
            req.url ?? '/',
            `http://${req.headers.host ?? `${host}:${config.port}`}`
        );
        const origin = url.origin;

        if (oauth) {
            applyCors(req, res);
            if (req.method === 'OPTIONS') {
                res.writeHead(204).end();
                return;
            }
            if (req.method === 'GET') {
                if (url.pathname.startsWith(PROTECTED_RESOURCE_PATH)) {
                    sendJson(res, 200, {
                        resource: `${origin}${mcpPath}`,
                        authorization_servers: [idpUrl],
                        bearer_methods_supported: ['header'],
                        scopes_supported: scopes()
                    });
                    return;
                }
                if (url.pathname === AUTH_SERVER_PATH || url.pathname === OPENID_PATH) {
                    sendJson(res, 200, {
                        issuer: idpUrl,
                        authorization_endpoint: `${idpUrl}/authorize`,
                        token_endpoint: `${idpUrl}/token`,
                        jwks_uri: `${idpUrl}/jwks`,
                        registration_endpoint: `${idpUrl}/register`,
                        response_types_supported: ['code'],
                        grant_types_supported: ['authorization_code', 'refresh_token'],
                        code_challenge_methods_supported: ['S256'],
                        token_endpoint_auth_methods_supported: ['none'],
                        scopes_supported: scopes()
                    });
                    return;
                }
                if (url.pathname === LOGIN_PATH) {
                    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                    res.end(loginPage(`${idpUrl}/authorize`));
                    return;
                }
            }
        }

        if (url.pathname !== mcpPath) {
            sendJson(res, 404, { error: 'Not found' });
            return;
        }

        if (oauth && hasProtectedTools && !hasBearerCredential({ headers: req.headers })) {
            const resource = `${origin}${mcpPath}`;
            const metadataUrl = `${origin}${PROTECTED_RESOURCE_PATH}`;
            const scope = config.oauthScope ?? 'mcp';
            res.setHeader(
                'WWW-Authenticate',
                `Bearer error="invalid_token", realm="mcp", resource_metadata="${metadataUrl}", resource="${resource}", scope="${scope}"`
            );
            sendJson(res, 401, jsonRpcError(-32001, 'Unauthorized'));
            return;
        }

        await handleMcp(req, res);
    }

    async function handleMcp(req: IncomingMessage, res: ServerResponse): Promise<void> {
        const sessionId = headerValue(req.headers['mcp-session-id']);

        if (req.method === 'POST') {
            const body = await readJson(req);
            if (body === undefined) {
                sendJson(res, 400, jsonRpcError(-32700, 'Parse error'));
                return;
            }
            if (sessionId) {
                const session = sessions.get(sessionId);
                if (!session) {
                    sendJson(res, 404, jsonRpcError(-32001, 'Session not found'));
                    return;
                }
                await session.transport.handleRequest(req, res, body);
                return;
            }
            if (!isInitializeRequest(body)) {
                sendJson(res, 400, jsonRpcError(-32000, 'Missing mcp-session-id'));
                return;
            }
            const server = runtime.createSessionServer();
            const transport = new StreamableHTTPServerTransport({
                sessionIdGenerator: () => randomUUID(),
                onsessioninitialized: (id) => {
                    sessions.set(id, { transport, server });
                }
            });
            transport.onclose = () => {
                if (transport.sessionId) {
                    sessions.delete(transport.sessionId);
                }
            };
            await server.connect(transport);
            await transport.handleRequest(req, res, body);
            return;
        }

        if (req.method === 'GET' || req.method === 'DELETE') {
            const session = sessionId ? sessions.get(sessionId) : undefined;
            if (!session) {
                sendJson(res, sessionId ? 404 : 400, jsonRpcError(-32000, 'Invalid session'));
                return;
            }
            await session.transport.handleRequest(req, res);
            return;
        }

        res.setHeader('Allow', 'GET, POST, DELETE');
        sendJson(res, 405, jsonRpcError(-32000, 'Method not allowed'));
    }

    function scopes(): string[] {
        return (config.oauthScope ?? 'mcp').split(/\s+/).filter(Boolean);
    }

    await new Promise<void>((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(config.port, host, () => {
            httpServer.off('error', reject);
            resolve();
        });
    });
    console.error(
        `toolfactory-mcp (${config.mode}) listening on http://${host}:${config.port}${mcpPath}`
    );

    const shutdown = (): void => {
        for (const { transport } of sessions.values()) {
            void transport.close();
        }
        httpServer.close(() => process.exit(0));
        httpServer.closeAllConnections();
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}

function normalizePath(path: string): string {
    return path.startsWith('/') ? path : `/${path}`;
}

function headerValue(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function applyCors(req: IncomingMessage, res: ServerResponse): void {
    const configured = process.env.MCP_HTTP_CORS_ORIGIN?.trim();
    if (configured) {
        res.setHeader('Access-Control-Allow-Origin', configured);
    } else {
        const origin = req.headers.origin;
        if (typeof origin === 'string' && origin.length > 0) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Vary', 'Origin');
        }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, mcp-session-id');
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
}

function jsonRpcError(code: number, message: string): object {
    return { jsonrpc: '2.0', error: { code, message }, id: null };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(chunk as Buffer);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        return undefined;
    }
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function loginPage(idpAuthorizeUrl: string): string {
    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sign in</title></head>
<body>
<h1>Sign in</h1>
<p><a href="${escapeHtml(idpAuthorizeUrl)}">Continue to identity provider</a></p>
</body>
</html>`;
}
