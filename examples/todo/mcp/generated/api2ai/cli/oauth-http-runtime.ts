/**
 * Generated OAuth + stateful MCP Streamable HTTP runtime (static tools import).
 */
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as http from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { ListToolsRequestSchema, type ListToolsResult } from '@modelcontextprotocol/sdk/types.js';
import * as z from 'zod/v4';
import { loggingAdapter } from '../../../src/utils/logging-adapter.js';

const LOCAL_ENV_FILES = ['.env', '.env.local'];

/** Host context inside MCP server templates. Tool modules use ApiHostContext; this wider shape is shared across stdio/HTTP hosts. */
type ApiLikeHostContext = {
    baseUrl?: string;
    credential?: string;
};

type VerifyCredentialFn = (credential: string) => void | Promise<void>;

type TokenExchangeFn = (idpCredential: string) => Promise<string>;

type GeneratedHostModule = {
    generatedTools: Array<{
        toolName: string;
        title?: string;
        description: string;
        access?: string;
        annotations?: {
            readOnlyHint?: boolean;
            destructiveHint?: boolean;
            idempotentHint?: boolean;
            openWorldHint?: boolean;
        };
    }>;
    invokeTool: (
        toolName: string,
        args?: Record<string, unknown>,
        hostContext?: unknown
    ) => Promise<unknown>;
    inputZodByTool?: Record<string, unknown>;
    mcpServerName?: string;
    mcpServerVersion?: string;
    mcpBuildGeneratedAt?: string;
    requiresAuth: boolean;
    verifyCredential?: VerifyCredentialFn;
    tokenExchange?: TokenExchangeFn;
};

function stripOptionalQuotes(value: string): string {
    if (value.length < 2) {
        return value;
    }
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
        return value.slice(1, -1);
    }
    return value;
}

function parseEnvLine(line: string): [string, string] | undefined {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith('#')) {
        return undefined;
    }
    const assignment = trimmed.startsWith('export ') ? trimmed.slice('export '.length).trim() : trimmed;
    const separator = assignment.indexOf('=');
    if (separator <= 0) {
        return undefined;
    }
    const key = assignment.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
        return undefined;
    }
    const value = stripOptionalQuotes(assignment.slice(separator + 1).trim());
    return [key, value];
}

function ancestorDirectories(startDir: string): string[] {
    const directories: string[] = [];
    let current = path.resolve(startDir);
    while (true) {
        directories.unshift(current);
        const parent = path.dirname(current);
        if (parent === current) {
            break;
        }
        current = parent;
    }
    return directories;
}

function loadLocalEnvFiles(startDirs: string[], options?: { refresh?: boolean }): string[] {
    const refresh = options?.refresh === true;
    const protectedKeys = refresh ? new Set<string>() : new Set(Object.keys(process.env));
    const loadedKeys = new Set<string>();
    const loadedFiles: string[] = [];
    const visitedFiles = new Set<string>();
    for (const startDir of startDirs) {
        for (const directory of ancestorDirectories(startDir)) {
            for (const fileName of LOCAL_ENV_FILES) {
                const filePath = path.join(directory, fileName);
                if (visitedFiles.has(filePath) || !fs.existsSync(filePath)) {
                    continue;
                }
                visitedFiles.add(filePath);
                const content = fs.readFileSync(filePath, 'utf-8');
                const overrideExisting = fileName === '.env.local';
                for (const line of content.split(/\r?\n/u)) {
                    const parsed = parseEnvLine(line);
                    if (!parsed) {
                        continue;
                    }
                    const [key, value] = parsed;
                    if (overrideExisting || !protectedKeys.has(key) || loadedKeys.has(key)) {
                        process.env[key] = value;
                        loadedKeys.add(key);
                    }
                }
                loadedFiles.push(filePath);
            }
        }
    }
    return loadedFiles;
}





function formatToolError(err: unknown): string {
    if (err instanceof Error) {
        return err.message;
    }
    return String(err);
}

function readGeneratedModule(imported: Record<string, unknown>): GeneratedHostModule {
    const generatedTools = imported.generatedTools;
    const invokeTool = imported.invokeTool;
    if (!Array.isArray(generatedTools)) {
        throw new Error('Generated module must export "generatedTools" array.');
    }
    if (typeof invokeTool !== 'function') {
        throw new Error('Generated module must export async "invokeTool" function.');
    }
    const inputZodByTool = imported.inputZodByTool;
    const mcpServerName = imported.mcpServerName;
    const mcpServerVersion = imported.mcpServerVersion;
    const mcpBuildGeneratedAt = imported.mcpBuildGeneratedAt;
    const verifyCredential = imported.verifyCredential;
    const verifyCredentialFn =
        typeof verifyCredential === 'function' ? (verifyCredential as VerifyCredentialFn) : undefined;
    const tokenExchange = imported.tokenExchange;
    const tokenExchangeFn =
        typeof tokenExchange === 'function' ? (tokenExchange as TokenExchangeFn) : undefined;
    return {
        generatedTools: generatedTools as Array<{
            toolName: string;
            title?: string;
            description: string;
            access?: string;
            annotations?: {
                readOnlyHint?: boolean;
                destructiveHint?: boolean;
                idempotentHint?: boolean;
                openWorldHint?: boolean;
            };
        }>,
        invokeTool: invokeTool as (
            toolName: string,
            args?: Record<string, unknown>,
            hostContext?: unknown
        ) => Promise<unknown>,
        inputZodByTool:
            inputZodByTool && typeof inputZodByTool === 'object' && !Array.isArray(inputZodByTool)
                ? (inputZodByTool as Record<string, unknown>)
                : undefined,
        mcpServerName: typeof mcpServerName === 'string' ? mcpServerName : undefined,
        mcpServerVersion: typeof mcpServerVersion === 'string' ? mcpServerVersion : undefined,
        mcpBuildGeneratedAt: typeof mcpBuildGeneratedAt === 'string' ? mcpBuildGeneratedAt : undefined,
        requiresAuth: imported.requiresAuth === true,
        verifyCredential: verifyCredentialFn,
        tokenExchange: tokenExchangeFn
    };
}

function requireMcpServerIdentity(generated: GeneratedHostModule): { name: string; version: string } {
    const name = generated.mcpServerName?.trim();
    const version = generated.mcpServerVersion?.trim();
    if (!name) {
        throw new Error('Generated module must export "mcpServerName". Regenerate tool code.');
    }
    if (!version) {
        throw new Error('Generated module must export "mcpServerVersion". Regenerate tool code.');
    }
    return { name, version };
}

function formatMcpBuildLine(generated: GeneratedHostModule): string | undefined {
    const semver = generated.mcpServerVersion?.trim();
    const buildAt = generated.mcpBuildGeneratedAt?.trim();
    if (semver && buildAt) {
        return semver + ' · ' + buildAt;
    }
    return semver ?? buildAt;
}

function formatMcpDisplayVersion(generated: GeneratedHostModule): string {
    const line = formatMcpBuildLine(generated);
    if (!line) {
        throw new Error('Generated module must export "mcpServerVersion". Regenerate tool code.');
    }
    return line;
}

function formatMcpServerVersionFields(generated: GeneratedHostModule): { label: string; value: string }[] {
    const semver = generated.mcpServerVersion?.trim();
    const buildAt = generated.mcpBuildGeneratedAt?.trim();
    const fields: { label: string; value: string }[] = [];
    if (semver) {
        fields.push({ label: 'Version:', value: semver });
    }
    if (buildAt) {
        fields.push({ label: 'Build:', value: buildAt });
    }
    return fields;
}

type McpServerIcon = { src: string; mimeType: string };

/** Tool Factory brand icon when --icon is omitted (compact PNG). */
const DEFAULT_MCP_SERVER_ICONS: McpServerIcon[] = [
    {
        src: 'data:image/png;base64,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',
        mimeType: 'image/png'
    }
];

const MCP_ICON_MAX_BYTES = 204800;

function mimeTypeForIconPath(iconPath: string): string {
    const lower = iconPath.toLowerCase();
    if (lower.endsWith('.svg')) {
        throw new Error('MCP icon must be a raster image (PNG/JPEG/WebP); SVG is not supported: ' + iconPath);
    }
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
        return 'image/jpeg';
    }
    if (lower.endsWith('.webp')) {
        return 'image/webp';
    }
    if (lower.endsWith('.png')) {
        return 'image/png';
    }
    throw new Error('MCP icon must be .png, .jpg, .jpeg, or .webp: ' + iconPath);
}

function resolveMcpServerIcons(iconPath: string | undefined): McpServerIcon[] {
    const trimmed = iconPath?.trim();
    if (!trimmed) {
        return DEFAULT_MCP_SERVER_ICONS;
    }
    if (!fs.existsSync(trimmed)) {
        throw new Error('MCP icon file not found: ' + trimmed);
    }
    const bytes = fs.readFileSync(trimmed);
    if (bytes.byteLength > MCP_ICON_MAX_BYTES) {
        throw new Error(
            'MCP icon exceeds ' +
                MCP_ICON_MAX_BYTES +
                ' bytes (' +
                bytes.byteLength +
                '): ' +
                trimmed
        );
    }
    const mimeType = mimeTypeForIconPath(trimmed);
    return [
        {
            src: 'data:' + mimeType + ';base64,' + bytes.toString('base64'),
            mimeType
        }
    ];
}

function requireInputZodSchema(inputZodByTool: Record<string, unknown> | undefined, toolName: string): z.ZodTypeAny {
    if (!inputZodByTool) {
        throw new Error('Generated module must export "inputZodByTool". Regenerate tool code.');
    }
    const schema = inputZodByTool[toolName];
    if (!schema || typeof schema !== 'object') {
        throw new Error(`Generated module inputZodByTool has no schema for tool "${toolName}". Regenerate tool code.`);
    }
    return schema as z.ZodTypeAny;
}

/** Log when the MCP client requests tools/list (wraps SDK handler set by registerTool). */
function attachListToolsDebugLogging(mcpServer: McpServer, generated: GeneratedHostModule): void {
    type ListToolsHandler = (request: unknown, extra: unknown) => Promise<ListToolsResult>;
    const handlers = (mcpServer.server as unknown as { _requestHandlers: Map<string, ListToolsHandler> })._requestHandlers;
    const previous = handlers.get('tools/list');
    if (!previous) {
        return;
    }
    mcpServer.server.setRequestHandler(ListToolsRequestSchema, async (request, extra) => {
        loggingAdapter.debug('listTools', {
            toolCount: generated.generatedTools.length,
            toolNames: generated.generatedTools.map((t) => t.toolName)
        });
        return previous(request, extra);
    });
}

async function registerMcpTools(
    server: McpServer,
    generated: GeneratedHostModule,
    options: { envDirs: string[]; resolveContext: () => ApiLikeHostContext | Promise<ApiLikeHostContext> }
): Promise<void> {
    for (const tool of generated.generatedTools) {
        const inputSchema = requireInputZodSchema(generated.inputZodByTool, tool.toolName);
        server.registerTool(
            tool.toolName,
            {
                title: typeof tool.title === 'string' && tool.title.length > 0 ? tool.title : undefined,
                description: tool.description,
                inputSchema,
                annotations: tool.annotations
            },
            async (args) => {
                loadLocalEnvFiles(options.envDirs, { refresh: true });
                const hostContext = await Promise.resolve(options.resolveContext());
                try {
                    const result = await generated.invokeTool(
                        tool.toolName,
                        (args ?? {}) as Record<string, unknown>,
                        hostContext
                    );
                    return {
                        content: [
                            {
                                type: 'text',
                                text: JSON.stringify(result, null, 2)
                            }
                        ]
                    };
                } catch (err) {
                    return {
                        isError: true,
                        content: [
                            {
                                type: 'text',
                                text: formatToolError(err)
                            }
                        ]
                    };
                }
            }
        );
    }
    attachListToolsDebugLogging(server, generated);
}

function formatStartupFieldLine(label: string, value: string): string {
    const pad = ' '.repeat(Math.max(1, 10 - label.length));
    return '     ' + label + pad + value;
}

function printMcpHostStartupBanner(options: {
    serverName: string;
    transport: string;
    status?: 'ready' | 'warning';
    note?: string;
    fields: { label: string; value: string }[];
}): void {
    const status = options.status ?? 'ready';
    const glyph = status === 'warning' ? '▲' : '●';
    const lines = [
        '',
        '  ┌─ ' + options.serverName + ' (' + options.transport + ') ' + glyph + ' ' + status + ' ─'
    ];
    if (options.note) {
        lines.push(formatStartupFieldLine('Note:', options.note));
    }
    for (const field of options.fields) {
        lines.push(formatStartupFieldLine(field.label, field.value));
    }
    lines.push('  └────────────────────────────────────────────');
    lines.push('');
    loggingAdapter.banner(lines);
}

function describeUpstreamEnvField(
    _generated: GeneratedHostModule,
    hostConfig: { baseUrlEnvKey?: string }
): { label: string; value: string } | undefined {
    const key = hostConfig.baseUrlEnvKey?.trim();
    if (!key) {
        return undefined;
    }
    const set = Boolean(process.env[key]?.trim());
    return { label: 'Upstream:', value: key + (set ? '' : ' (unset)') };
}

function collectMissingEnvNote(keys: (string | undefined)[]): string | undefined {
    const missing = keys.filter((key): key is string => Boolean(key?.trim())).filter((key) => !process.env[key]?.trim());
    if (missing.length === 0) {
        return undefined;
    }
    return missing.join(', ') + ' unset — tool calls may fail until set in .env';
}

function requireMcpServerDisplayName(generated: GeneratedHostModule): string {
    const { name } = requireMcpServerIdentity(generated);
    return name;
}

async function readMcpHttpJsonBody(req: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    if (chunks.length === 0) {
        return undefined;
    }
    const text = Buffer.concat(chunks).toString('utf-8');
    if (text.trim().length === 0) {
        return undefined;
    }
    return JSON.parse(text) as unknown;
}

function writeJsonRpcError(res: ServerResponse, status: number, code: number, message: string): void {
    if (res.headersSent) {
        return;
    }
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(
        JSON.stringify({
            jsonrpc: '2.0',
            error: { code, message },
            id: null
        })
    );
}

function writeJsonRpcInternalError(res: ServerResponse): void {
    writeJsonRpcError(res, 500, -32_603, 'Internal server error');
}

/** GET/DELETE without an established session — spec-allowed probe response (HTTP clients verifying connection). */
function writeJsonRpcMethodNotAllowed(res: ServerResponse): void {
    writeJsonRpcError(res, 405, -32_000, 'Method not allowed.');
}

type OAuthHttpHostRuntimeConfig = {
    baseUrlEnvKey?: string;
    iconPath?: string;
    envDirs: string[];
    listenHost: string;
    port: number;
    mcpPath: string;
    oauthIdpUrl: string;
    oauthScope: string;
};

type McpOAuthSession = {
    sessionId: string;
    credential?: string;
    sourceCredential?: string;
    verifiedAt?: number;
    exchangedAt?: number;
    createdAt: number;
};

/** IdP Bearer → portal/API credential (shared by gate + session resolver). */
const oauthCredentialByInbound = new Map<string, string>();

function parseOAuthHttpHostArgv(argv: string[], envDirs: string[]): OAuthHttpHostRuntimeConfig {
    let baseUrlEnv: string | undefined;
    let iconPath: string | undefined;
    let listenHost = '127.0.0.1';
    let port: number | undefined;
    let mcpPath = '/mcp';
    let oauthIdpUrl: string | undefined;
    let oauthScope = 'mcp';
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--base-url-env') {
            baseUrlEnv = argv[++i];
            if (!baseUrlEnv) {
                throw new Error('Missing value after --base-url-env');
            }
            continue;
        }
        if (arg === '--icon') {
            iconPath = argv[++i];
            if (!iconPath) {
                throw new Error('Missing value after --icon');
            }
            continue;
        }
        if (arg === '--oauth-idp-url') {
            oauthIdpUrl = argv[++i];
            if (!oauthIdpUrl) {
                throw new Error('Missing value after --oauth-idp-url');
            }
            continue;
        }
        if (arg === '--oauth-scope') {
            oauthScope = argv[++i];
            if (!oauthScope?.trim()) {
                throw new Error('Missing value after --oauth-scope');
            }
            continue;
        }
        if (arg === '--host') {
            listenHost = argv[++i];
            if (!listenHost) {
                throw new Error('Missing value after --host');
            }
            continue;
        }
        if (arg === '--port') {
            const raw = argv[++i];
            if (!raw) {
                throw new Error('Missing value after --port');
            }
            port = Number.parseInt(raw, 10);
            if (!Number.isFinite(port) || port <= 0) {
                throw new Error('Invalid --port value: ' + raw);
            }
            continue;
        }
        if (arg === '--path') {
            mcpPath = argv[++i];
            if (!mcpPath) {
                throw new Error('Missing value after --path');
            }
            if (!mcpPath.startsWith('/')) {
                mcpPath = '/' + mcpPath;
            }
            continue;
        }
        if (arg.startsWith('-')) {
            throw new Error('Unknown option: ' + arg);
        }
        throw new Error('Unexpected positional argument: ' + arg);
    }
    if (port === undefined) {
        throw new Error('Required: --port <number>');
    }
    if (!oauthIdpUrl?.trim()) {
        throw new Error('Required: --oauth-idp-url <url>');
    }
    return {
        baseUrlEnvKey: baseUrlEnv,
        iconPath,
        envDirs,
        listenHost,
        port,
        mcpPath,
        oauthIdpUrl: oauthIdpUrl.replace(/\/$/, ''),
        oauthScope: oauthScope.trim()
    };
}

function readBearerFromHeaders(headers: Record<string, string | string[] | undefined>): string | undefined {
    const raw = headers.authorization ?? headers.Authorization;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value !== 'string') {
        return undefined;
    }
    const match = /^Bearer\s+(.+)$/i.exec(value.trim());
    return match?.[1]?.trim() || undefined;
}

function generatedHasProtectedTool(generated: GeneratedHostModule): boolean {
    return generated.generatedTools.some((t) => t.access === 'protected');
}

function validateOAuthHttpHostAtStartup(
    httpHostConfig: OAuthHttpHostRuntimeConfig,
    _generated: GeneratedHostModule
): void {
    
    const baseUrlKey = httpHostConfig.baseUrlEnvKey?.trim();
    if (!baseUrlKey) {
        throw new Error('Required: --base-url-env <ENV_VAR_NAME>');
    }
    const baseUrl = process.env[baseUrlKey]?.trim();
    if (!baseUrl) {
        throw new Error(
            'Environment variable "' + baseUrlKey + '" is missing or empty (required by --base-url-env).'
        );
    }
    
}

function resolveOAuthHostBaseUrl(httpHostConfig: OAuthHttpHostRuntimeConfig): string {
    const baseUrlKey = httpHostConfig.baseUrlEnvKey?.trim();
    const baseUrl = baseUrlKey ? process.env[baseUrlKey]?.trim() : undefined;
    if (!baseUrl) {
        throw new Error('Missing host base URL. Pass --base-url-env on oauth-http-mcp-server.js and set the variable.');
    }
    return baseUrl;
}

function oauthHostContextBaseUrlFields(
    httpHostConfig: OAuthHttpHostRuntimeConfig,
    _generated: GeneratedHostModule
): Pick<ApiLikeHostContext, 'baseUrl'> {
    return { baseUrl: resolveOAuthHostBaseUrl(httpHostConfig) };
}

async function resolveOAuthSessionCredential(
    generated: GeneratedHostModule,
    inboundIdpToken: string,
    session: McpOAuthSession | undefined
): Promise<string> {
    const inbound = inboundIdpToken.trim();
    if (
        session?.exchangedAt &&
        session.credential &&
        session.sourceCredential === inbound
    ) {
        return session.credential;
    }

    const cached = oauthCredentialByInbound.get(inbound);
    if (cached) {
        if (session) {
            session.credential = cached;
            session.sourceCredential = inbound;
            session.exchangedAt = Date.now();
            session.verifiedAt = Date.now();
        }
        return cached;
    }

    let credential = inbound;
    const exchange = generated.tokenExchange;
    if (typeof exchange === 'function') {
        credential = String(await exchange(inbound)).trim();
        if (!credential) {
            throw new Error('tokenExchange returned an empty credential.');
        }
    }

    const verify = generated.verifyCredential;
    if (typeof verify === 'function') {
        await verify(credential);
    }

    oauthCredentialByInbound.set(inbound, credential);

    if (session) {
        session.credential = credential;
        session.sourceCredential = inbound;
        session.exchangedAt = Date.now();
        session.verifiedAt = Date.now();
    }

    return credential;
}

async function verifyCredentialForGate(
    generated: GeneratedHostModule,
    bearer: string | undefined,
    session?: McpOAuthSession
): Promise<boolean> {
    const token = bearer?.trim();
    if (!token) {
        return false;
    }
    if (!generated.requiresAuth) {
        return true;
    }
    const verify = generated.verifyCredential;
    const exchange = generated.tokenExchange;
    if (typeof verify !== 'function' && typeof exchange !== 'function') {
        return true;
    }
    try {
        await resolveOAuthSessionCredential(generated, token, session);
        return true;
    } catch {
        return false;
    }
}

async function resolveHostContextForOAuthSession(
    httpHostConfig: OAuthHttpHostRuntimeConfig,
    generated: GeneratedHostModule,
    headers: Record<string, string | string[] | undefined>,
    sessionStore: Map<string, McpOAuthSession>,
    sessionId: string | undefined
): Promise<ApiLikeHostContext> {
    const apiFields = oauthHostContextBaseUrlFields(httpHostConfig, generated);
    let session = sessionId ? sessionStore.get(sessionId) : undefined;
    if (sessionId && !session) {
        session = { sessionId, createdAt: Date.now() };
        sessionStore.set(sessionId, session);
    }

    const bearer = readBearerFromHeaders(headers);
    const inbound = bearer?.trim();

    if (
        session?.exchangedAt &&
        session.credential &&
        (!inbound || session.sourceCredential === inbound)
    ) {
        return {
            ...apiFields,
            credential: session.credential
        };
    }

    if (!inbound) {
        if (session?.credential) {
            return {
                ...apiFields,
                credential: session.credential
            };
        }
        return { ...apiFields };
    }

    const credential = await resolveOAuthSessionCredential(generated, inbound, session);

    return {
        ...apiFields,
        credential
    };
}

function oauthResourceMetadataDocument(httpHostConfig: OAuthHttpHostRuntimeConfig): Record<string, unknown> {
    const resource = 'http://' + httpHostConfig.listenHost + ':' + httpHostConfig.port + httpHostConfig.mcpPath;
    return {
        resource,
        authorization_servers: [httpHostConfig.oauthIdpUrl],
        bearer_methods_supported: ['header'],
        scopes_supported: [httpHostConfig.oauthScope]
    };
}

/** Browser clients discover OAuth metadata from the MCP host origin — endpoints must point at the real IdP. */
function oauthAuthorizationServerMetadataDocument(httpHostConfig: OAuthHttpHostRuntimeConfig): Record<string, unknown> {
    const idp = httpHostConfig.oauthIdpUrl;
    return {
        issuer: idp,
        authorization_endpoint: idp + '/authorize',
        token_endpoint: idp + '/token',
        jwks_uri: idp + '/jwks',
        registration_endpoint: idp + '/register',
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none'],
        scopes_supported: [httpHostConfig.oauthScope]
    };
}

/**
 * Browser CORS for oauth HTTP host. Set MCP_HTTP_CORS_ORIGIN for a fixed origin; otherwise reflect Origin when present.
 */
function applyMcpHttpCors(req: IncomingMessage, res: ServerResponse, env: NodeJS.ProcessEnv = process.env): void {
    const configured = env.MCP_HTTP_CORS_ORIGIN?.trim();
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

function sendOAuthUnauthorized(res: ServerResponse, httpHostConfig: OAuthHttpHostRuntimeConfig): void {
    const resource = 'http://' + httpHostConfig.listenHost + ':' + httpHostConfig.port + httpHostConfig.mcpPath;
    const metadataUrl =
        'http://' + httpHostConfig.listenHost + ':' + httpHostConfig.port + '/.well-known/oauth-protected-resource';
    res.writeHead(401, {
        'content-type': 'application/json',
        'www-authenticate':
            'Bearer error="invalid_token", realm="mcp", resource_metadata="' +
            metadataUrl +
            '", resource="' +
            resource +
            '", scope="' +
            httpHostConfig.oauthScope +
            '"'
    });
    res.end(
        JSON.stringify({
            jsonrpc: '2.0',
            error: { code: -32_001, message: 'Unauthorized' },
            id: null
        })
    );
}

function printOAuthHttpStartupBanner(
    generated: GeneratedHostModule,
    httpHostConfig: OAuthHttpHostRuntimeConfig
): void {
    const url =
        'http://' + httpHostConfig.listenHost + ':' + httpHostConfig.port + httpHostConfig.mcpPath;
    const fields: { label: string; value: string }[] = [
        { label: 'URL:', value: url },
        { label: 'Auth:', value: 'OAuth Bearer (MCP login)' },
        { label: 'Scope:', value: httpHostConfig.oauthScope },
        { label: 'IdP URL:', value: httpHostConfig.oauthIdpUrl }
    ];
    fields.push(...formatMcpServerVersionFields(generated));
    const upstream = describeUpstreamEnvField(generated, httpHostConfig);
    if (upstream) {
        fields.push(upstream);
    }
    const note = collectMissingEnvNote([httpHostConfig.baseUrlEnvKey]);
    printMcpHostStartupBanner({
        serverName: requireMcpServerDisplayName(generated),
        transport: 'oauth-http',
        status: note ? 'warning' : 'ready',
        note,
        fields
    });
}

type SessionEntry = {
    transport: StreamableHTTPServerTransport;
    server: McpServer;
    session: McpOAuthSession;
};

const sessionEntries = new Map<string, SessionEntry>();
const sessionStore = new Map<string, McpOAuthSession>();
const sessionHeaders = new Map<string, Record<string, string | string[] | undefined>>();

function defaultMcpEnvDirs(): string[] {
    const runtimeDir = path.dirname(fileURLToPath(import.meta.url));
    return [process.cwd(), path.join(runtimeDir, '..', 'tools')];
}

function isInitializeRequestBody(body: unknown): boolean {
    if (Array.isArray(body)) {
        return body.some((item) => isInitializeRequestBody(item));
    }
    if (!body || typeof body !== 'object') {
        return false;
    }
    const record = body as Record<string, unknown>;
    return record.jsonrpc === '2.0' && record.method === 'initialize';
}

function mcpRequiresBearerOnInitialize(generated: GeneratedHostModule): boolean {
    return generated.requiresAuth && generatedHasProtectedTool(generated);
}

function readSessionId(req: IncomingMessage): string | undefined {
    const raw = req.headers['mcp-session-id'];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

async function createMcpServerForSession(
    generated: GeneratedHostModule,
    httpHostConfig: OAuthHttpHostRuntimeConfig,
    sessionId: string,
    headers: Record<string, string | string[] | undefined>
): Promise<SessionEntry> {
    const { name } = requireMcpServerIdentity(generated);
    const server = new McpServer({
        name,
        version: formatMcpDisplayVersion(generated),
        icons: resolveMcpServerIcons(httpHostConfig.iconPath)
    });
    const session: McpOAuthSession = {
        sessionId,
        createdAt: Date.now()
    };
    sessionStore.set(sessionId, session);
    await registerMcpTools(server, generated, {
        envDirs: httpHostConfig.envDirs,
        resolveContext: async () => {
            const hdr = sessionHeaders.get(sessionId) ?? headers;
            return await resolveHostContextForOAuthSession(httpHostConfig, generated, hdr, sessionStore, sessionId);
        }
    });
    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => sessionId,
        onsessioninitialized: (sid) => {
            session.sessionId = sid;
        }
    });
    transport.onclose = () => {
        sessionEntries.delete(sessionId);
        sessionStore.delete(sessionId);
        sessionHeaders.delete(sessionId);
    };
    await server.connect(transport);
    return { transport, server, session };
}

async function handleOAuthMcpRequest(
    req: IncomingMessage,
    res: ServerResponse,
    generated: GeneratedHostModule,
    httpHostConfig: OAuthHttpHostRuntimeConfig
): Promise<void> {
    const headers = req.headers as Record<string, string | string[] | undefined>;
    const sessionIdHeader = readSessionId(req);
    const parsedBody = req.method === 'POST' ? await readMcpHttpJsonBody(req) : undefined;

    if (mcpRequiresBearerOnInitialize(generated)) {
        const bearer = readBearerFromHeaders(headers);
        const sessionForGate = sessionIdHeader ? sessionStore.get(sessionIdHeader) : undefined;
        const verified = await verifyCredentialForGate(generated, bearer, sessionForGate);
        if (!verified) {
            if (!sessionIdHeader && isInitializeRequestBody(parsedBody)) {
                sendOAuthUnauthorized(res, httpHostConfig);
                return;
            }
            if (sessionIdHeader && !sessionEntries.has(sessionIdHeader)) {
                sendOAuthUnauthorized(res, httpHostConfig);
                return;
            }
        }
    }

    let entry: SessionEntry | undefined;
    if (sessionIdHeader && sessionEntries.has(sessionIdHeader)) {
        entry = sessionEntries.get(sessionIdHeader);
    } else if (req.method === 'POST' && isInitializeRequestBody(parsedBody)) {
        const newSessionId = randomUUID();
        entry = await createMcpServerForSession(generated, httpHostConfig, newSessionId, headers);
        sessionEntries.set(newSessionId, entry);
    } else if (sessionIdHeader) {
        writeJsonRpcError(res, 404, -32_001, 'Session not found');
        return;
    } else if (req.method === 'POST') {
        writeJsonRpcError(res, 400, -32_000, 'Bad Request: Session ID required');
        return;
    } else {
        writeJsonRpcMethodNotAllowed(res);
        return;
    }

    if (!entry) {
        writeJsonRpcInternalError(res);
        return;
    }

    const activeSessionId = entry.session.sessionId;
    sessionHeaders.set(activeSessionId, headers);

    try {
        await entry.transport.handleRequest(req, res, parsedBody);
    } catch (err) {
        loggingAdapter.error('[mcp] oauth HTTP request failed', {
            error: err instanceof Error ? err.message : String(err)
        });
        if (!res.headersSent) {
            writeJsonRpcInternalError(res);
        }
    }
}

async function listenOAuthHttpMcp(
    generated: GeneratedHostModule,
    httpHostConfig: OAuthHttpHostRuntimeConfig
): Promise<void> {
    const httpServer = http.createServer(async (req, res) => {
        applyMcpHttpCors(req, res);
        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }

        const url = new URL(req.url ?? '/', 'http://' + (req.headers.host ?? 'localhost'));
        if (
            (url.pathname === '/.well-known/oauth-authorization-server' ||
                url.pathname === '/.well-known/openid-configuration') &&
            req.method === 'GET'
        ) {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(oauthAuthorizationServerMetadataDocument(httpHostConfig)));
            return;
        }
        if (url.pathname === '/.well-known/oauth-protected-resource') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(oauthResourceMetadataDocument(httpHostConfig)));
            return;
        }
        if (url.pathname === '/oauth/login') {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end(
                '<!doctype html><html><body><h1>MCP OAuth</h1><p>Use Cursor MCP &quot;Needs login&quot; for PKCE OAuth, or open the IDP authorize URL from MCP logs.</p><p>IDP: ' +
                    httpHostConfig.oauthIdpUrl +
                    '/authorize</p></body></html>'
            );
            return;
        }
        if (url.pathname !== httpHostConfig.mcpPath) {
            res.writeHead(404).end('Not found');
            return;
        }
        if (req.method === 'POST' || req.method === 'GET' || req.method === 'DELETE') {
            await handleOAuthMcpRequest(req, res, generated, httpHostConfig);
            return;
        }
        res.writeHead(405).end('Method not allowed');
    });

    await new Promise<void>((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(httpHostConfig.port, httpHostConfig.listenHost, () => {
            printOAuthHttpStartupBanner(generated, httpHostConfig);
            resolve();
        });
    });
}

export async function runOAuthHttpMcp(
    toolsModule: Record<string, unknown>,
    argv: string[],
    envDirs: string[] = defaultMcpEnvDirs()
): Promise<void> {
    loadLocalEnvFiles(envDirs);
    const generated = readGeneratedModule(toolsModule);
    const httpHostConfig = parseOAuthHttpHostArgv(argv, envDirs);
    if (!httpHostConfig.baseUrlEnvKey) {
        throw new Error('Required: --base-url-env <ENV_VAR_NAME>');
    }
    await validateOAuthHttpHostAtStartup(httpHostConfig, generated);
    await listenOAuthHttpMcp(generated, httpHostConfig);
}
