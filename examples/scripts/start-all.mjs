import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiRoot = path.join(root, 'todo-api/app');
const vanillaRoot = path.join(root, 'todo-ui/vanilla');
const idpRoot = path.join(root, 'oauth-idp');
const dataRoot = path.join(apiRoot, 'data');
const mcpRuntimeMain = path.join(
    root,
    'node_modules/@toolfactory.dev/mcp-runtime/out/adapters/mcp/main.js'
);
const todoMcpModule = path.join(root, 'todo-api/mcp/src/todo/generated/adapters/mcp/module.json');

const dbFile = path.join(dataRoot, 'todo.sqlite');

const children = [];
let shuttingDown = false;

function spawnApiWatch(label, env) {
    return spawnNode(['--watch', 'out/adapters/http/start.js'], {
        cwd: apiRoot,
        env,
        label
    });
}

const services = [
    {
        label: 'idp',
        ready: 'http://127.0.0.1:3060/.well-known/oauth-authorization-server',
        url: 'http://127.0.0.1:3060',
        mcp: '—',
        server: '',
        spawn: () =>
            spawnNode(['server.mjs'], {
                cwd: idpRoot,
                env: { TODO_OAUTH_IDP_PORT: '3060' },
                label: 'idp'
            })
    },
    {
        label: 'api',
        ready: 'http://127.0.0.1:3000/api',
        url: 'http://127.0.0.1:3000/api',
        mcp: 'todo-api, todo-api-dev',
        server: '',
        spawn: () =>
            spawnApiWatch('api', {
                PORT: '3000',
                TODO_DB: dbFile,
                TODO_DEV_EXECUTE: '1'
            })
    },
    {
        label: 'todo-api-oauth',
        ready: 'http://127.0.0.1:3070/mcp',
        readyOk: (res) => res.ok || [400, 401, 404, 405].includes(res.status),
        url: 'http://127.0.0.1:3070/mcp',
        mcp: 'todo-api-oauth',
        server: 'api :3000 · idp :3060',
        spawn: () =>
            spawnNode(
                [
                    mcpRuntimeMain,
                    '--module',
                    todoMcpModule,
                    '--mode',
                    'oauth',
                    '--port',
                    '3070',
                    '--base-url-env',
                    'TODOMVC_METACODE_BASE_URL',
                    '--oauth-idp-url',
                    'http://127.0.0.1:3060',
                    '--oauth-scope',
                    'todo'
                ],
                {
                    cwd: root,
                    env: {
                        TODOMVC_METACODE_BASE_URL: 'http://127.0.0.1:3000/api',
                        TODO_OAUTH_IDP_URL: 'http://127.0.0.1:3060'
                    },
                    label: 'todo-api-oauth'
                }
            )
    },
    {
        label: 'vanilla',
        ready: 'http://127.0.0.1:5183',
        url: 'http://127.0.0.1:5183',
        mcp: 'todo-ui',
        server: 'api :3000',
        spawn: () => spawnNpm(['run', 'start'], { cwd: vanillaRoot, label: 'vanilla' })
    }
];

function childEnv(extra = {}) {
    return { ...process.env, ...extra };
}

function spawnNode(args, { cwd, env, label }) {
    const child = spawn(process.execPath, args, {
        cwd,
        env: childEnv(env),
        stdio: ['ignore', 'pipe', 'pipe']
    });
    attachChild(child, label);
    return child;
}

function spawnApiTscWatch() {
    const child = spawn(
        'npx',
        ['tsc', '-b', 'tsconfig.src.json', '--watch', '--preserveWatchOutput'],
        {
            cwd: apiRoot,
            env: childEnv(),
            stdio: ['ignore', 'pipe', 'pipe'],
            shell: process.platform === 'win32'
        }
    );
    attachChild(child, 'api:tsc');
    return child;
}

function spawnNpm(args, { cwd, env, label }) {
    const child = spawn('npm', args, {
        cwd,
        env: childEnv(env),
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: process.platform === 'win32'
    });
    attachChild(child, label);
    return child;
}

function attachChild(child, label) {
    child.__label = label;
    children.push(child);
    const forward = (stream) => {
        stream?.on('data', (chunk) => {
            if (shuttingDown) return;
            const text = String(chunk);
            if (/npm warn Unknown env config/.test(text)) return;
            process.stderr.write(`[${label}] ${text}`);
        });
    };
    forward(child.stdout);
    forward(child.stderr);
    child.on('exit', (code, signal) => {
        if (shuttingDown || signal === 'SIGTERM' || signal === 'SIGKILL') return;
        console.error(`[${label}] exited ${code ?? signal}`);
        void shutdown(1);
    });
}

async function waitForUrl(url, { timeoutMs = 90_000, ok } = {}) {
    const start = Date.now();
    let lastErr;
    const accept = ok ?? ((res) => res.ok || res.status === 404);
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url);
            if (accept(res)) return;
            lastErr = new Error(`HTTP ${res.status}`);
        } catch (err) {
            lastErr = err;
        }
        await delay(250);
    }
    throw new Error(`timeout waiting for ${url}: ${lastErr?.message ?? lastErr}`);
}

async function stopChild(child) {
    if (!child || child.killed) return;
    child.kill('SIGTERM');
    await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        delay(4000).then(() => {
            if (!child.killed) child.kill('SIGKILL');
        })
    ]);
}

async function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('\nStopping all demos…');
    await Promise.all([...children].map(stopChild));
    process.exit(code);
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));

function buildApi() {
    if (process.env.SKIP_BUILD === '1') return;
    const entry = path.join(apiRoot, 'out/adapters/http/start.js');
    const force = !existsSync(entry);
    console.log(force ? 'Building todo-api/app (full)…' : 'Building todo-api/app…');
    const result = spawnSync(
        'npx',
        ['tsc', '-b', 'tsconfig.src.json', ...(force ? ['--force'] : [])],
        {
            cwd: apiRoot,
            stdio: 'inherit',
            shell: process.platform === 'win32',
            env: process.env
        }
    );
    if (result.status !== 0) {
        process.exit(result.status ?? 1);
    }
}

function resetDemoDatabases() {
    mkdirSync(dataRoot, { recursive: true });
    for (const file of [dbFile]) {
        for (const candidate of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) {
            if (existsSync(candidate)) {
                unlinkSync(candidate);
            }
        }
    }
}

async function main() {
    console.log('Stopping previous demo processes…');
    spawnSync(process.execPath, [path.join(root, 'scripts/kill-all.mjs')], {
        cwd: root,
        stdio: 'inherit'
    });

    buildApi();
    resetDemoDatabases();

    console.log('Starting demos (API: tsc --watch + node --watch; FE: Vite HMR)…');
    spawnApiTscWatch();
    for (const service of services) {
        service.spawn();
    }

    for (const service of services) {
        process.stdout.write(`  wait ${service.label} … `);
        await waitForUrl(service.ready, { ok: service.readyOk });
        console.log('ok');
    }

    const table = [
        ...services,
        {
            label: 'preview',
            url: 'http://127.0.0.1:5183/preview.html',
            mcp: '—',
            server: 'api :3000'
        }
    ];
    const labelWidth = Math.max(...table.map((s) => s.label.length));
    const urlWidth = Math.max(...table.map((s) => s.url.length));
    const serverWidth = Math.max(6, ...table.map((s) => s.server.length));
    const mcpWidth = Math.max(3, ...table.map((s) => s.mcp.length));
    console.log('\nAll up — edit sources without restart; Ctrl+C to stop.\n');
    console.log(
        `${'script'.padEnd(labelWidth)}  ${'url'.padEnd(urlWidth)}  ${'server'.padEnd(serverWidth)}  mcp`
    );
    console.log(
        `${'-'.repeat(labelWidth)}  ${'-'.repeat(urlWidth)}  ${'-'.repeat(serverWidth)}  ${'-'.repeat(mcpWidth)}`
    );
    for (const service of table) {
        console.log(
            `${service.label.padEnd(labelWidth)}  ${service.url.padEnd(urlWidth)}  ${service.server.padEnd(serverWidth)}  ${service.mcp}`
        );
    }
    console.log(`\nFile DB (journal = call bags): ${dbFile}`);
    console.log(
        '\nOne API world on :3000 (todo-api → /api, todo-api-oauth → /api with login, todo-api-dev → /dev/execute).\n' +
            'API TS changes recompile once; the API process reloads via node --watch.'
    );

    await new Promise(() => {});
}

main().catch(async (err) => {
    console.error(err);
    await shutdown(1);
});
