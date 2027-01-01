import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const requireFromRuntime = createRequire(
    path.join(root, 'node_modules/@toolfactory.dev/mcp-runtime/package.json')
);

const { Client } = await import(
    pathToFileURL(requireFromRuntime.resolve('@modelcontextprotocol/sdk/client/index.js')).href
);
const { StdioClientTransport } = await import(
    pathToFileURL(requireFromRuntime.resolve('@modelcontextprotocol/sdk/client/stdio.js')).href
);

const runtimeMain = path.join(
    root,
    'node_modules/@toolfactory.dev/mcp-runtime/out/adapters/mcp/main.js'
);

const API_PORT = Number(process.env.SMOKE_API_PORT || 3460);

const children = [];

function childEnv(extra = {}) {
    return { ...process.env, ...extra };
}

function spawnNode(args, { cwd, env, label }) {
    const child = spawn(process.execPath, args, {
        cwd,
        env: childEnv(env),
        stdio: ['ignore', 'pipe', 'pipe']
    });
    child.__label = label;
    children.push(child);
    child.stderr?.on('data', (chunk) => {
        process.stderr.write(`[${label}] ${chunk}`);
    });
    child.on('exit', (code, signal) => {
        if (code && code !== 0 && signal !== 'SIGTERM') {
            console.error(`[${label}] exited ${code ?? signal}`);
        }
    });
    return child;
}

async function waitForUrl(
    url,
    { timeoutMs = 60_000, ok = (res) => res.ok || res.status === 404 } = {}
) {
    const start = Date.now();
    let lastErr;
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url);
            if (ok(res)) return;
            lastErr = new Error(`HTTP ${res.status}`);
        } catch (err) {
            lastErr = err;
        }
        await delay(250);
    }
    throw new Error(`timeout waiting for ${url}: ${lastErr?.message ?? lastErr}`);
}

async function callMcp({ name, moduleRel, baseUrlEnv, baseUrl, tool, args = {} }) {
    const modulePath = path.join(root, moduleRel);
    const transport = new StdioClientTransport({
        command: process.execPath,
        args: [
            runtimeMain,
            '--module',
            modulePath,
            '--mode',
            'stdio',
            '--base-url-env',
            baseUrlEnv
        ],
        env: {
            [baseUrlEnv]: baseUrl
        },
        stderr: 'pipe'
    });
    const client = new Client({ name: `smoke-${name}`, version: '0.0.0' });
    try {
        await client.connect(transport);
        const result = await client.callTool({ name: tool, arguments: args });
        if (result.isError) {
            const text = Array.isArray(result.content)
                ? result.content
                      .map((c) => (c.type === 'text' ? c.text : JSON.stringify(c)))
                      .join('\n')
                : String(result.content);
            throw new Error(text || 'tool returned isError');
        }
        return result;
    } finally {
        await client.close().catch(() => {});
        await transport.close().catch(() => {});
    }
}

async function smoke(label, fn) {
    process.stdout.write(`smoke ${label} … `);
    try {
        await fn();
        console.log('ok');
        return true;
    } catch (err) {
        console.log('FAIL');
        const message =
            err instanceof Error
                ? err.stack || err.message
                : typeof err === 'string'
                  ? err
                  : JSON.stringify(err);
        console.error(`  ${message}`);
        return false;
    }
}

function startApi({ port, label }) {
    return spawnNode(['out/adapters/http/start.js'], {
        cwd: path.join(root, 'todo-api/app'),
        env: {
            PORT: String(port),
            TODO_DB: ':memory:',
            TODO_DEV_EXECUTE: '1',
            TODO_GATEWAY_PASSTHROUGH: '1'
        },
        label
    });
}

async function stopChild(child) {
    if (!child || child.killed) return;
    child.kill('SIGTERM');
    await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        delay(3000).then(() => {
            if (!child.killed) child.kill('SIGKILL');
        })
    ]);
    const idx = children.indexOf(child);
    if (idx >= 0) children.splice(idx, 1);
}

async function shutdown() {
    await Promise.all([...children].map(stopChild));
}

process.on('SIGINT', () => {
    void shutdown().then(() => process.exit(130));
});
process.on('SIGTERM', () => {
    void shutdown().then(() => process.exit(143));
});

async function main() {
    const results = [];

    const api = startApi({ port: API_PORT, label: 'api' });
    await waitForUrl(`http://127.0.0.1:${API_PORT}/api`);

    results.push(
        await smoke('todo-api', () =>
            callMcp({
                name: 'todo-api',
                moduleRel: 'todo-api/mcp/src/todo/generated/adapters/mcp/module.json',
                baseUrlEnv: 'TODOMVC_METACODE_BASE_URL',
                baseUrl: `http://127.0.0.1:${API_PORT}/api`,
                tool: 'getAllCategories'
            })
        )
    );

    results.push(
        await smoke('todo-api-dev', () =>
            callMcp({
                name: 'todo-api-dev',
                moduleRel: 'todo-api/mcp-dev/src/todo/generated/adapters/mcp/module.json',
                baseUrlEnv: 'TODOMVC_METACODE_DEV_BASE_URL',
                baseUrl: `http://127.0.0.1:${API_PORT}`,
                tool: 'dev_todo_getAllCategories',
                args: { id: 'smoke-dev-getAllCategories' }
            })
        )
    );

    await stopChild(api);
    await shutdown();

    const failed = results.filter((ok) => !ok).length;
    if (failed > 0) {
        console.error(`MCP smoke failed: ${failed}/${results.length}`);
        process.exitCode = 1;
        return;
    }
    console.log(`MCP smoke ok: ${results.length}/${results.length}`);
}

main().catch(async (err) => {
    console.error(err);
    await shutdown();
    process.exitCode = 1;
});
