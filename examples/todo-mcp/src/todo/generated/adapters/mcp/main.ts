#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { type AdapterConfig, createMcpAdapter } from './adapter.js';
import type { AdapterMode } from './credentials.js';
import { runHttpAdapter } from './http.js';

const MODES: AdapterMode[] = ['stdio', 'public', 'passthrough', 'oauth'];

export function parseAdapterArgv(argv: string[]): AdapterConfig {
    const config: AdapterConfig = { mode: 'stdio' };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--mode') {
            const value = argv[++i];
            if (!value || !MODES.includes(value as AdapterMode)) {
                throw new Error(`--mode must be one of: ${MODES.join(', ')}`);
            }
            config.mode = value as AdapterMode;
            continue;
        }
        if (arg === '--base-url-env') {
            config.baseUrlEnvKey = requireValue(argv, ++i, '--base-url-env');
            continue;
        }
        if (arg === '--auth-env') {
            config.authEnvKey = requireValue(argv, ++i, '--auth-env');
            continue;
        }
        if (arg === '--auth-header') {
            config.authHeader = requireValue(argv, ++i, '--auth-header');
            continue;
        }
        if (arg === '--sqlite-path-env') {
            config.sqlitePathEnvKey = requireValue(argv, ++i, '--sqlite-path-env');
            continue;
        }
        if (arg === '--database-url-env') {
            config.databaseUrlEnvKey = requireValue(argv, ++i, '--database-url-env');
            continue;
        }
        if (arg === '--port') {
            const raw = requireValue(argv, ++i, '--port');
            const port = Number(raw);
            if (!Number.isInteger(port) || port <= 0) {
                throw new Error(`Invalid --port: ${raw}`);
            }
            config.port = port;
            continue;
        }
        if (arg === '--host') {
            config.host = requireValue(argv, ++i, '--host');
            continue;
        }
        if (arg === '--path') {
            config.mcpPath = requireValue(argv, ++i, '--path');
            continue;
        }
        if (arg === '--oauth-idp-url') {
            config.oauthIdpUrl = requireValue(argv, ++i, '--oauth-idp-url');
            continue;
        }
        if (arg === '--oauth-scope') {
            config.oauthScope = requireValue(argv, ++i, '--oauth-scope');
            continue;
        }
        if (arg === '--help' || arg === '-h') {
            printHelp();
            process.exit(0);
        }
        throw new Error(`Unknown argument: ${arg}`);
    }
    return config;
}

function requireValue(argv: string[], index: number, flag: string): string {
    const value = argv[index];
    if (!value) {
        throw new Error(`Missing value after ${flag}`);
    }
    return value;
}

function printHelp(): void {
    console.error(`Usage:
  toolfactory-mcp --mode <stdio|public|passthrough|oauth> [options]

Options:
  --base-url-env VAR       Env var with HTTP API base URL
  --auth-env VAR           Env var with credential (stdio / HTTP fallback)
  --auth-header NAME       Header for passthrough (default: x-api-token)
  --sqlite-path-env VAR    Env var with SQLite path
  --database-url-env VAR   Env var with PostgreSQL connection URL
  --port N                 Listen port (required for public, passthrough, oauth)
  --host HOST              Listen host for HTTP modes (default: 127.0.0.1)
  --path PATH              MCP endpoint path for HTTP modes (default: /mcp)
  --oauth-idp-url URL      Identity provider base URL (required for oauth)
  --oauth-scope SCOPES     Space-separated scopes advertised in oauth mode

Modes:
  stdio        credential from --auth-env
  public       no credential
  passthrough  credential from --auth-header, fallback --auth-env
  oauth        credential from Authorization: Bearer; 401 without it
`);
}

export async function runAdapter(argv: string[] = process.argv.slice(2)): Promise<void> {
    const config = parseAdapterArgv(argv);
    const runtime = createMcpAdapter(config);

    if (config.mode === 'stdio') {
        const transport = new StdioServerTransport();
        await runtime.server.connect(transport);
        return;
    }

    await runHttpAdapter(runtime);
}

const isMain =
    process.argv[1] !== undefined &&
    (process.argv[1].endsWith('/adapters/mcp/main.js') ||
        process.argv[1].endsWith('\\adapters\\mcp\\main.js') ||
        process.argv[1].endsWith('/main.ts'));

if (isMain) {
    runAdapter().catch((err) => {
        console.error(err instanceof Error ? err.message : err);
        process.exit(1);
    });
}
