import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiRoot = path.join(root, 'todo-api/app');
const vueRoot = path.join(root, 'todo-web/vue');
const vanillaRoot = path.join(root, 'todo-web/vanilla');
const dataRoot = path.join(apiRoot, 'data');
const adminRunner = path.join(root, 'scripts/run-sqlite3-admin.mjs');

const dbFiles = {
    product: path.join(dataRoot, 'todo-product.sqlite'),
    dev: path.join(dataRoot, 'todo-dev.sqlite'),
    sim: path.join(dataRoot, 'todo-sim.sqlite')
};

const adminPorts = {
    product: 3891,
    dev: 3892,
    sim: 3893
};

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
        label: 'api',
        ready: 'http://127.0.0.1:3000/api',
        url: 'http://127.0.0.1:3000/api',
        mcp: 'todomcp',
        server: '',
        spawn: () =>
            spawnApiWatch('api', {
                PORT: '3000',
                TODO_DB: dbFiles.product
            })
    },
    {
        label: 'api:dev',
        ready: 'http://127.0.0.1:3001/api',
        url: 'http://127.0.0.1:3001/api',
        mcp: 'todomcp-dev',
        server: '',
        spawn: () =>
            spawnApiWatch('api:dev', {
                PORT: '3001',
                TODO_DB: dbFiles.dev,
                TODO_DEV_EXECUTE: '1'
            })
    },
    {
        label: 'api:sim',
        ready: 'http://127.0.0.1:3002/api',
        url: 'http://127.0.0.1:3002/api',
        mcp: 'todomcp-sim',
        server: '',
        spawn: () =>
            spawnApiWatch('api:sim', {
                PORT: '3002',
                TODO_DB: dbFiles.sim,
                TODO_DEV_EXECUTE: '1',
                METACODE_SIMULATION: '1'
            })
    },
    {
        label: 'vue',
        ready: 'http://127.0.0.1:5173',
        url: 'http://127.0.0.1:5173',
        mcp: '—',
        server: 'api :3000',
        spawn: () => spawnNpm(['run', 'start'], { cwd: vueRoot, label: 'vue' })
    },
    {
        label: 'vue:dev',
        ready: 'http://127.0.0.1:5174',
        url: 'http://127.0.0.1:5174',
        mcp: 'todomcp-vue-dev',
        server: 'api:dev :3001',
        spawn: () => spawnNpm(['run', 'dev'], { cwd: vueRoot, label: 'vue:dev' })
    },
    {
        label: 'vue:sim',
        ready: 'http://127.0.0.1:5175',
        url: 'http://127.0.0.1:5175',
        mcp: 'todomcp-vue-sim',
        server: '',
        spawn: () => spawnNpm(['run', 'dev:sim'], { cwd: vueRoot, label: 'vue:sim' })
    },
    {
        label: 'vanilla',
        ready: 'http://127.0.0.1:5183',
        url: 'http://127.0.0.1:5183',
        mcp: '—',
        server: 'api :3000',
        spawn: () => spawnNpm(['run', 'start'], { cwd: vanillaRoot, label: 'vanilla' })
    },
    {
        label: 'vanilla:dev',
        ready: 'http://127.0.0.1:5184',
        url: 'http://127.0.0.1:5184',
        mcp: 'todomcp-vanilla-dev',
        server: 'api:dev :3001',
        spawn: () => spawnNpm(['run', 'dev'], { cwd: vanillaRoot, label: 'vanilla:dev' })
    },
    {
        label: 'vanilla:sim',
        ready: 'http://127.0.0.1:5185',
        url: 'http://127.0.0.1:5185',
        mcp: 'todomcp-vanilla-sim',
        server: '',
        spawn: () => spawnNpm(['run', 'dev:sim'], { cwd: vanillaRoot, label: 'vanilla:sim' })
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

async function waitForUrl(url, { timeoutMs = 90_000 } = {}) {
    const start = Date.now();
    let lastErr;
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url);
            if (res.ok || res.status === 404) return;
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
    for (const file of Object.values(dbFiles)) {
        for (const candidate of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) {
            if (existsSync(candidate)) {
                unlinkSync(candidate);
            }
        }
    }
}

async function waitForTcp(port, { timeoutMs = 30_000, label } = {}) {
    const start = Date.now();
    let lastErr;
    while (Date.now() - start < timeoutMs) {
        try {
            await new Promise((resolve, reject) => {
                const socket = net.connect({ host: '127.0.0.1', port }, () => {
                    socket.end();
                    resolve();
                });
                socket.on('error', reject);
            });
            return;
        } catch (err) {
            lastErr = err;
        }
        await delay(200);
    }
    throw new Error(
        `timeout waiting for ${label ?? `tcp :${port}`}: ${lastErr?.message ?? lastErr}`
    );
}

function spawnSqliteAdmin(label, dbPath, port) {
    return spawnNode([adminRunner, dbPath], {
        cwd: root,
        env: { PORT: String(port) },
        label
    });
}

async function startSqliteAdmins() {
    const admins = [
        { label: 'sqlite3-admin:product', db: dbFiles.product, port: adminPorts.product },
        { label: 'sqlite3-admin:dev', db: dbFiles.dev, port: adminPorts.dev },
        { label: 'sqlite3-admin:sim', db: dbFiles.sim, port: adminPorts.sim }
    ];
    for (const admin of admins) {
        if (!existsSync(admin.db)) {
            console.warn(`[${admin.label}] missing ${admin.db} — skipped`);
            continue;
        }
        spawnSqliteAdmin(admin.label, admin.db, admin.port);
        process.stdout.write(`  wait ${admin.label} … `);
        await waitForTcp(admin.port, { label: admin.label });
        console.log('ok');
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
        await waitForUrl(service.ready);
        console.log('ok');
    }

    console.log('Starting SQLite admin (categories/todos/journal in each DB)…');
    await startSqliteAdmins();

    const labelWidth = Math.max(...services.map((s) => s.label.length));
    const urlWidth = Math.max(...services.map((s) => s.url.length));
    const serverWidth = Math.max(6, ...services.map((s) => s.server.length));
    const mcpWidth = Math.max(3, ...services.map((s) => s.mcp.length));
    console.log('\nAll up — edit sources without restart; Ctrl+C to stop.\n');
    console.log(
        `${'script'.padEnd(labelWidth)}  ${'url'.padEnd(urlWidth)}  ${'server'.padEnd(serverWidth)}  mcp`
    );
    console.log(
        `${'-'.repeat(labelWidth)}  ${'-'.repeat(urlWidth)}  ${'-'.repeat(serverWidth)}  ${'-'.repeat(mcpWidth)}`
    );
    for (const service of services) {
        console.log(
            `${service.label.padEnd(labelWidth)}  ${service.url.padEnd(urlWidth)}  ${service.server.padEnd(serverWidth)}  ${service.mcp}`
        );
    }
    console.log('\nSQLite admin (same file as todos — open table `journal` for call bags):');
    console.log(
        `  - product :${adminPorts.product}  http://127.0.0.1:${adminPorts.product}  ${dbFiles.product}`
    );
    console.log(
        `  - dev     :${adminPorts.dev}  http://127.0.0.1:${adminPorts.dev}  ${dbFiles.dev}`
    );
    console.log(
        `  - sim     :${adminPorts.sim}  http://127.0.0.1:${adminPorts.sim}  ${dbFiles.sim}`
    );
    console.log(
        '\nWeb Dev/Sim MCP: open the matching URL in a browser tab (WS bridge).\n' +
            'API TS changes recompile once; all three API processes reload via node --watch.'
    );

    await new Promise(() => {});
}

main().catch(async (err) => {
    console.error(err);
    await shutdown(1);
});
