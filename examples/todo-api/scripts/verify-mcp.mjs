import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CATEGORY_ID = '00000000-0000-4000-8000-000000000001';

const todoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examplesRoot = path.resolve(todoRoot, '..');
const mcpRoot = path.resolve(examplesRoot, 'todo-mcp');
const requireFromMcp = createRequire(path.join(mcpRoot, 'package.json'));
const requireFromExamples = createRequire(path.join(examplesRoot, 'package.json'));
const { Client } = requireFromMcp('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = requireFromMcp('@modelcontextprotocol/sdk/client/stdio.js');

const ownServer = process.env.TODOMVC_METACODE_BASE_URL === undefined;
const port = Number(process.env.VERIFY_PORT ?? 3456);
const baseUrl = process.env.TODOMVC_METACODE_BASE_URL ?? `http://127.0.0.1:${port}/api`;
const devBaseUrl =
    process.env.TODOMVC_METACODE_DEV_BASE_URL ??
    (ownServer ? `http://127.0.0.1:${port}` : baseUrl.replace(/\/api\/?$/, ''));
let passed = 0;

function pass(label) {
    passed += 1;
    console.log(`  ✓ ${label}`);
}

function section(title) {
    console.log(`\n${title}`);
}

function textOf(result) {
    return (result.content ?? []).map((block) => ('text' in block ? block.text : '')).join('\n');
}

function parseJson(text) {
    if (typeof text !== 'string' || text.trim() === '') {
        return null;
    }
    return JSON.parse(text);
}

function bodyOf(callResult) {
    assert.equal(callResult.isError, false, `expected success, got error:\n${callResult.text}`);
    return parseJson(callResult.text);
}

async function waitForApi(url) {
    for (let i = 0; i < 50; i++) {
        try {
            const res = await fetch(`${url}/todos/all?categoryId=${DEFAULT_CATEGORY_ID}`);
            if (res.ok) return;
        } catch {
            // not ready yet
        }
        await sleep(100);
    }
    throw new Error(`API did not become ready at ${url}`);
}

function freeListenPort(listenPort) {
    let out = '';
    try {
        out = execSync(`lsof -tiTCP:${listenPort} -sTCP:LISTEN`, {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore']
        }).trim();
    } catch {
        return;
    }
    for (const pid of out.split(/\s+/).filter(Boolean)) {
        try {
            process.kill(Number(pid), 'SIGTERM');
        } catch {
            // already gone
        }
    }
}

console.log(`MCP verify → ${baseUrl}${ownServer ? ' (ephemeral :memory:)' : ''}`);

let server;
if (ownServer) {
    freeListenPort(port);
    await sleep(200);
    server = spawn(process.execPath, ['out/adapters/http/start.js'], {
        cwd: todoRoot,
        env: {
            ...process.env,
            TODO_DB: ':memory:',
            PORT: String(port),
            TODO_DEV_EXECUTE: '1',
            TODO_GATEWAY_PASSTHROUGH: '1'
        },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    server.stderr?.on('data', (chunk) => process.stderr.write(chunk));
    await waitForApi(baseUrl);
    pass(`API ready on ${baseUrl}`);
}

const runtimeMain = requireFromExamples.resolve(
    '@toolfactory.dev/mcp-runtime/adapters/mcp/main.js'
);
const moduleJson = path.join(mcpRoot, 'out/todo/generated/adapters/mcp/module.json');

const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
        runtimeMain,
        '--module',
        moduleJson,
        '--mode',
        'stdio',
        '--base-url-env',
        'TODOMVC_METACODE_BASE_URL'
    ],
    cwd: mcpRoot,
    env: { ...process.env, TODOMVC_METACODE_BASE_URL: baseUrl }
});

const client = new Client({ name: 'todomvc-metacode-verify', version: '1.0.0' });

try {
    await client.connect(transport);

    async function call(name, args) {
        const result = await client.callTool({ name, arguments: args });
        return { text: textOf(result), isError: result.isError === true };
    }

    function assertEmpty(callResult) {
        assert.equal(bodyOf(callResult), null);
    }

    function assertTodo(body, expected) {
        assert.ok(body.todo);
        assert.equal(body.todo.id, expected.id);
        assert.equal(body.todo.description, expected.description);
        assert.equal(body.todo.done, expected.done);
        assert.equal(body.todo.categoryId, expected.categoryId);
        assert.ok(body.todo.createdDateTime);
        if (expected.dueDate !== undefined) {
            assert.equal(body.todo.dueDate, expected.dueDate);
        }
    }

    section('01 create-category');
    assert.deepEqual(bodyOf(await call('createCategory', { uuid: 'cat-work', name: 'work' })), {
        category: { categoryId: 'cat-work', name: 'work' }
    });
    pass('createCategory work → { category }');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })), {
        todoList: []
    });
    pass('getAllTodos cat-work → empty list');

    section('02 create-todo-and-list');
    assertTodo(
        bodyOf(
            await call('createTodo', {
                uuid: 'todo-a',
                description: 'buy milk',
                categoryId: 'cat-work',
                dueDate: '2026-01-02'
            })
        ),
        {
            id: 'todo-a',
            description: 'buy milk',
            done: false,
            categoryId: 'cat-work',
            dueDate: '2026-01-02'
        }
    );
    pass('createTodo todo-a');
    assertTodo(
        bodyOf(
            await call('createTodo', {
                uuid: 'todo-b',
                description: 'buy bread',
                categoryId: 'cat-work',
                dueDate: '2026-01-01'
            })
        ),
        {
            id: 'todo-b',
            description: 'buy bread',
            done: false,
            categoryId: 'cat-work',
            dueDate: '2026-01-01'
        }
    );
    pass('createTodo todo-b');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })), {
        todoList: [
            { id: 'todo-b', description: 'buy bread', done: false, dueDate: '2026-01-01' },
            { id: 'todo-a', description: 'buy milk', done: false, dueDate: '2026-01-02' }
        ]
    });
    pass('getAllTodos cat-work → sorted by dueDate');
    assertTodo(
        bodyOf(
            await call('createTodo', {
                uuid: 'def-1',
                description: 'inbox',
                categoryId: DEFAULT_CATEGORY_ID
            })
        ),
        { id: 'def-1', description: 'inbox', done: false, categoryId: DEFAULT_CATEGORY_ID }
    );
    pass('createTodo def-1 in defaultCategory');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: DEFAULT_CATEGORY_ID })), {
        todoList: [{ id: 'def-1', description: 'inbox', done: false }]
    });
    pass('getAllTodos defaultCategory → def-1');

    section('03 toggle-todo');
    assertTodo(bodyOf(await call('toggleTodo', { id: 'todo-a' })), {
        id: 'todo-a',
        description: 'buy milk',
        done: true,
        categoryId: 'cat-work'
    });
    pass('toggleTodo todo-a → done true');
    assert.equal(
        bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })).todoList.find(
            (t) => t.id === 'todo-a'
        ).done,
        true
    );
    pass('list confirms todo-a done');
    assertTodo(bodyOf(await call('toggleTodo', { id: 'todo-a' })), {
        id: 'todo-a',
        description: 'buy milk',
        done: false,
        categoryId: 'cat-work'
    });
    pass('toggleTodo todo-a → done false');

    section('04 toggle-all');
    assert.deepEqual(bodyOf(await call('createCategory', { uuid: 'cat-mix', name: 'mix' })), {
        category: { categoryId: 'cat-mix', name: 'mix' }
    });
    pass('prep createCategory mix');
    assertTodo(
        bodyOf(
            await call('createTodo', {
                uuid: 'm1',
                description: 'open',
                categoryId: 'cat-mix',
                dueDate: '2026-02-01'
            })
        ),
        {
            id: 'm1',
            description: 'open',
            done: false,
            categoryId: 'cat-mix',
            dueDate: '2026-02-01'
        }
    );
    pass('prep createTodo m1');
    assertTodo(
        bodyOf(
            await call('createTodo', {
                uuid: 'm2',
                description: 'done',
                categoryId: 'cat-mix',
                dueDate: '2026-02-02'
            })
        ),
        {
            id: 'm2',
            description: 'done',
            done: false,
            categoryId: 'cat-mix',
            dueDate: '2026-02-02'
        }
    );
    pass('prep createTodo m2');
    assertTodo(bodyOf(await call('toggleTodo', { id: 'm2' })), {
        id: 'm2',
        description: 'done',
        done: true,
        categoryId: 'cat-mix'
    });
    pass('prep toggleTodo m2 → done');
    assertEmpty(await call('toggleAll', { categoryId: 'cat-mix' }));
    pass('toggleAll mix → all done');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-mix' })).todoList, [
        { id: 'm1', description: 'open', done: true, dueDate: '2026-02-01' },
        { id: 'm2', description: 'done', done: true, dueDate: '2026-02-02' }
    ]);
    pass('list mix all done');
    assertEmpty(await call('toggleAll', { categoryId: 'cat-mix' }));
    pass('toggleAll mix → all open');
    assert.deepEqual(
        bodyOf(await call('getAllTodos', { categoryId: 'cat-mix' })).todoList.map(
            (item) => item.done
        ),
        [false, false]
    );
    pass('list mix all open');

    section('05 update-todo');
    assertEmpty(
        await call('updateTodo', {
            id: 'todo-a',
            description: 'buy oat milk',
            dueDate: '2026-01-02'
        })
    );
    pass('updateTodo todo-a description');
    assert.deepEqual(
        bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })).todoList.find(
            (t) => t.id === 'todo-a'
        ),
        {
            id: 'todo-a',
            description: 'buy oat milk',
            done: false,
            dueDate: '2026-01-02'
        }
    );
    pass('list confirms buy oat milk');

    section('06 clear-done');
    assertTodo(bodyOf(await call('toggleTodo', { id: 'todo-b' })), {
        id: 'todo-b',
        description: 'buy bread',
        done: true,
        categoryId: 'cat-work'
    });
    pass('prep toggleTodo todo-b → done');
    assertEmpty(await call('clearDone', { categoryId: 'cat-work' }));
    pass('clearDone work');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })), {
        todoList: [
            { id: 'todo-a', description: 'buy oat milk', done: false, dueDate: '2026-01-02' }
        ]
    });
    pass('list work → only todo-a');

    section('07 delete-todo');
    assertEmpty(await call('deleteTodo', { id: 'todo-a' }));
    pass('deleteTodo todo-a');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-work' })), {
        todoList: []
    });
    pass('list work → empty');

    section('08 missing-targets');
    const missingTodo = await call('createTodo', {
        description: 'orphan',
        categoryId: 'missing'
    });
    assert.equal(missingTodo.isError, true);
    assert.match(missingTodo.text, /HTTP 400/);
    assert.match(missingTodo.text, /category missing does not exist\./);
    pass('createTodo missing category → 400');

    const missingToggle = await call('toggleTodo', { id: 'no-such' });
    assert.equal(missingToggle.isError, true);
    assert.match(missingToggle.text, /todo with id no-such does not exist\./);
    pass('toggleTodo no-such → 400');

    const missingAll = await call('toggleAll', { categoryId: 'missing' });
    assert.equal(missingAll.isError, true);
    assert.match(missingAll.text, /category missing does not exist\./);
    pass('toggleAll missing → 400');

    const missingClear = await call('clearDone', { categoryId: 'missing' });
    assert.equal(missingClear.isError, true);
    assert.match(missingClear.text, /category missing does not exist\./);
    pass('clearDone missing → 400');

    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'missing' })), {
        todoList: null
    });
    pass('getAllTodos missing → todoList null');

    const missingUpdate = await call('updateTodo', { id: 'no-such', description: 'gone' });
    assert.equal(missingUpdate.isError, true);
    assert.match(missingUpdate.text, /todo with id no-such does not exist\./);
    pass('updateTodo no-such → 400');
    assertEmpty(await call('deleteTodo', { id: 'no-such' }));
    pass('deleteTodo no-such → empty 200');

    section('09 duplicate-category');
    const duplicate = await call('createCategory', { name: 'work' });
    assert.equal(duplicate.isError, true);
    assert.match(duplicate.text, /HTTP 409/);
    assert.match(duplicate.text, /category name work already exists/);
    pass('createCategory work again → 409');

    section('10 category rename and cascade delete');
    assert.deepEqual(
        bodyOf(await call('updateCategory', { categoryId: 'cat-work', name: 'office' })),
        { category: { categoryId: 'cat-work', name: 'office' } }
    );
    pass('updateCategory work → office');
    assertEmpty(await call('deleteCategory', { categoryId: 'cat-mix' }));
    pass('deleteCategory mix cascades todos');
    assert.deepEqual(bodyOf(await call('getAllTodos', { categoryId: 'cat-mix' })), {
        todoList: null
    });
    pass('getAllTodos mix → null after delete');

    console.log(`\n${passed} checks passed (MCP → API)`);
} finally {
    await client.close().catch(() => {});
}

const devMcpRoot = path.resolve(examplesRoot, 'todo-dev-mcp');
const moduleDevJson = path.join(devMcpRoot, 'out/todo/generated/adapters/mcp/module.json');
const devTransport = new StdioClientTransport({
    command: process.execPath,
    args: [
        runtimeMain,
        '--module',
        moduleDevJson,
        '--mode',
        'stdio',
        '--base-url-env',
        'TODOMVC_METACODE_DEV_BASE_URL'
    ],
    cwd: devMcpRoot,
    env: { ...process.env, TODOMVC_METACODE_DEV_BASE_URL: devBaseUrl }
});

const devClient = new Client({ name: 'todomvc-metacode-dev-verify', version: '1.0.0' });

try {
    await waitForApi(baseUrl);
    await devClient.connect(devTransport);

    async function callDev(name, args) {
        const result = await devClient.callTool({ name, arguments: args });
        return { text: textOf(result), isError: result.isError === true };
    }

    section('11 dev-catalog id/timestamp smoke');
    assert.deepEqual(
        bodyOf(await callDev('dev_createCategory', { id: 'cat-dev-smoke', name: 'dev-smoke' })),
        {
            category: { categoryId: 'cat-dev-smoke', name: 'dev-smoke' }
        }
    );
    pass('dev_createCategory');

    const fixedCreated = '2019-06-15T12:00:00.000Z';
    const created = bodyOf(
        await callDev('dev_createTodo', {
            description: 'time travel',
            categoryId: 'cat-dev-smoke',
            id: 'dev-todo-1',
            timestamp: fixedCreated
        })
    );
    assert.equal(created.todo.id, 'dev-todo-1');
    assert.equal(created.todo.createdDateTime, fixedCreated);
    assert.equal(created.todo.description, 'time travel');
    pass('dev_createTodo with fixed id/timestamp');

    console.log(`\n${passed} checks passed (MCP → API + Dev)`);
} finally {
    await devClient.close().catch(() => {});
    if (server && !server.killed) {
        server.kill('SIGTERM');
    }
}
