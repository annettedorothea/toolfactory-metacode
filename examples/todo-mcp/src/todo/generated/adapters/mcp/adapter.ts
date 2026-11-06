import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    type CallToolResult,
    type ListToolsResult
} from '@modelcontextprotocol/sdk/types.js';
import { resolveCredential } from '../../../resolveCredential.js';
import { createTodoHttpGateways } from '../../todoHttpGateways.js';
import type { TodoGateways } from '../../types.js';
import { catalog, mcpServerName, mcpServerVersion } from './catalog.js';
import {
    type AdapterMode,
    type CredentialRequest,
    type CredentialSource,
    credentialSourceForMode
} from './credentials.js';
import { type DispatchDeps, dispatchTool, toolResultToMcp } from './dispatch.js';

export type AdapterConfig = {
    mode: AdapterMode;
    baseUrlEnvKey?: string;
    authEnvKey?: string;
    authHeader?: string;
    sqlitePathEnvKey?: string;
    databaseUrlEnvKey?: string;
    port?: number;
    host?: string;
    mcpPath?: string;
    oauthIdpUrl?: string;
    oauthScope?: string;
};

export type AdapterRuntime = {
    server: Server;
    config: AdapterConfig;
    credentials: CredentialSource;
    gateways: TodoGateways;
    resolveDeps: (request?: CredentialRequest) => Promise<DispatchDeps>;
    createSessionServer: (getRequest?: () => CredentialRequest | undefined) => Server;
};

export function createMcpAdapter(config: AdapterConfig): AdapterRuntime {
    const credentials = credentialSourceForMode(config.mode, {
        authEnvKey: config.authEnvKey,
        authHeader: config.authHeader
    });

    const gateways: TodoGateways = {
        ...createTodoHttpGateways({
            baseUrl: config.baseUrlEnvKey ? process.env[config.baseUrlEnvKey]?.trim() : undefined
        })
    };

    const resolveDeps = async (request?: CredentialRequest): Promise<DispatchDeps> => ({
        gateways,
        credential: await resolveCredential(credentials.read(request))
    });

    const createSessionServer = (getRequest?: () => CredentialRequest | undefined): Server => {
        const server = new Server(
            { name: mcpServerName, version: mcpServerVersion },
            { capabilities: { tools: {} } }
        );
        registerHandlers(server, getRequest);
        return server;
    };

    const registerHandlers = (
        server: Server,
        getRequest?: () => CredentialRequest | undefined
    ): void => {
        server.setRequestHandler(ListToolsRequestSchema, async (): Promise<ListToolsResult> => ({
            tools: catalog
                .filter((tool) => tool.toolName !== 'whoami' || config.mode === 'oauth')
                .map((tool) => ({
                    name: tool.toolName,
                    title: tool.title,
                    description: tool.description,
                    inputSchema: tool.inputSchema,
                    annotations: tool.annotations
                }))
        }));

        server.setRequestHandler(
            CallToolRequestSchema,
            async (request, extra): Promise<CallToolResult> => {
                const toolName = request.params.name;
                const args = (request.params.arguments ?? {}) as Record<string, unknown>;
                try {
                    const result = await dispatchTool(
                        toolName,
                        args,
                        await resolveDeps(
                            extra.requestInfo
                                ? { headers: extra.requestInfo.headers }
                                : getRequest?.()
                        )
                    );
                    return toolResultToMcp(result);
                } catch (err) {
                    const message = err instanceof Error ? err.message : String(err);
                    return {
                        isError: true,
                        content: [{ type: 'text', text: message }]
                    };
                }
            }
        );
    };

    return {
        server: createSessionServer(),
        config,
        credentials,
        gateways,
        resolveDeps,
        createSessionServer
    };
}
