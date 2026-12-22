import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, it } from 'node:test';
import { createTodoApp } from './app.js';
import { DEFAULT_CATEGORY_ID, openTestTodoDb, readJournal } from '../sqlite/todoDb.js';
import { DEMO_API_KEY } from '../../todo/demoApiKey.js';
import { REDACTED_CREDENTIAL } from '../../generated/utils/bagForJournal.js';

async function listen(
    app: ReturnType<typeof createTodoApp>['app']
): Promise<{ baseUrl: string; close: () => Promise<void> }> {
    const server = http.createServer(app);
    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    return {
        baseUrl: `http://127.0.0.1:${port}`,
        close: () =>
            new Promise<void>((resolve, reject) => {
                server.close((err) => (err ? reject(err) : resolve()));
            })
    };
}

async function call(
    baseUrl: string,
    path: string,
    init?: RequestInit
): Promise<{ status: number; text: string }> {
    const res = await fetch(`${baseUrl}${path}`, init);
    return { status: res.status, text: await res.text() };
}

function jsonBody(value: unknown): RequestInit {
    return {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(value)
    };
}

function withApiKey(init?: RequestInit): RequestInit {
    const headers = new Headers(init?.headers);
    headers.set('x-api-key', DEMO_API_KEY);
    return { ...init, headers };
}

function listedWithoutCreated(
    todoList: Array<Record<string, unknown> & { createdDateTime?: string }>
): Array<Record<string, unknown>> {
    return todoList.map(({ createdDateTime, ...rest }) => {
        assert.equal(typeof createdDateTime, 'string');
        assert.ok((createdDateTime as string).length > 0);
        return rest;
    });
}

function categoryIdOf(text: string): string {
    const body = JSON.parse(text) as { category: { categoryId: string; name: string } };
    assert.equal(typeof body.category.categoryId, 'string');
    assert.ok(body.category.categoryId.length > 0);
    return body.category.categoryId;
}

function todoIdOf(text: string): string {
    const body = JSON.parse(text) as { todo: { id: string } };
    assert.equal(typeof body.todo.id, 'string');
    assert.ok(body.todo.id.length > 0);
    return body.todo.id;
}

describe('todo http api', () => {
    it('health reports devExecute and db kind', async () => {
        const { app } = createTodoApp(openTestTodoDb(), {
            enableDevExecute: true,
            dbPath: ':memory:'
        });
        const { baseUrl, close } = await listen(app);
        try {
            const res = await call(baseUrl, '/api');
            assert.equal(res.status, 200);
            const body = JSON.parse(res.text);
            assert.equal(body.ok, true);
            assert.equal(body.devExecute, true);
            assert.equal(body.db, 'memory');
            assert.equal(body.dbPath, ':memory:');
            assert.equal(body.productMcp, 'todomcp');
            assert.equal(body.modes.devExecute.active, true);
            assert.equal(body.modes.devExecute.mcp, 'todomcp-dev');
            assert.match(body.modes.devExecute.meaning, /todomcp-dev/);
            assert.match(body.modes.devExecute.meaning, /reset/);
        } finally {
            await close();
        }
    });

    it('dev execute is off by default', async () => {
        const { app } = createTodoApp(openTestTodoDb());
        const { baseUrl, close } = await listen(app);
        try {
            const res = await call(baseUrl, '/dev/execute/todo/createTodo', {
                method: 'POST',
                ...jsonBody({
                    description: 'nope',
                    categoryId: 'work',
                    id: 'x',
                    timestamp: '2020-01-01T00:00:00.000Z'
                })
            });
            assert.equal(res.status, 404);
            const reset = await call(baseUrl, '/dev/execute/todo/reset', {
                method: 'POST',
                ...jsonBody({ id: 'reset-off' })
            });
            assert.equal(reset.status, 404);
        } finally {
            await close();
        }
    });

    it('dev reset restores the clean demo db', async () => {
        const sqlite = openTestTodoDb();
        const { app } = createTodoApp(sqlite, { enableDevExecute: true });
        const { baseUrl, close } = await listen(app);
        try {
            const created = await call(baseUrl, '/dev/execute/todo/createCategory', {
                method: 'POST',
                ...jsonBody({ id: 'cat-work', name: 'work', credential: DEMO_API_KEY })
            });
            assert.equal(created.status, 200);

            const renamed = await call(baseUrl, '/dev/execute/todo/updateCategory', {
                method: 'POST',
                ...jsonBody({
                    categoryId: DEFAULT_CATEGORY_ID,
                    name: 'renamedDefault',
                    credential: DEMO_API_KEY
                })
            });
            assert.equal(renamed.status, 200);

            const todo = await call(baseUrl, '/dev/execute/todo/createTodo', {
                method: 'POST',
                ...jsonBody({
                    id: 'todo-dirty',
                    description: 'dirty',
                    categoryId: 'cat-work'
                })
            });
            assert.equal(todo.status, 200);
            assert.ok(readJournal(sqlite.db).length > 0);

            const reset = await call(baseUrl, '/dev/execute/todo/reset', {
                method: 'POST',
                ...jsonBody({ id: 'reset-1' })
            });
            assert.equal(reset.status, 200);
            assert.deepEqual(JSON.parse(reset.text), {
                ok: true,
                categories: [{ categoryId: DEFAULT_CATEGORY_ID, name: 'defaultCategory' }],
                todoList: []
            });
            assert.equal(readJournal(sqlite.db).length, 0);

            const categories = await call(baseUrl, '/api/categories');
            assert.equal(categories.status, 200);
            assert.deepEqual(JSON.parse(categories.text), {
                categories: [{ categoryId: DEFAULT_CATEGORY_ID, name: 'defaultCategory' }]
            });
            const todos = await call(baseUrl, `/api/todos/all?categoryId=${DEFAULT_CATEGORY_ID}`);
            assert.equal(todos.status, 200);
            assert.deepEqual(JSON.parse(todos.text), { todoList: [] });

            const productReset = await call(baseUrl, '/api/reset', {
                method: 'POST',
                ...jsonBody({ id: 'nope' })
            });
            assert.equal(productReset.status, 404);
        } finally {
            await close();
        }
    });

    it('dev execute runs ops with fixed id/timestamp when enabled', async () => {
        const { app } = createTodoApp(openTestTodoDb(), { enableDevExecute: true });
        const { baseUrl, close } = await listen(app);
        try {
            const fixedCreated = '2019-06-15T12:00:00.000Z';

            const category = await call(baseUrl, '/dev/execute/todo/createCategory', {
                method: 'POST',
                ...jsonBody({ id: 'cat-work', name: 'work', credential: DEMO_API_KEY })
            });
            assert.equal(category.status, 200);

            const created = await call(baseUrl, '/dev/execute/todo/createTodo', {
                method: 'POST',
                ...jsonBody({
                    id: 'todo-dev',
                    timestamp: fixedCreated,
                    description: 'time travel',
                    categoryId: 'cat-work'
                })
            });
            assert.equal(created.status, 200);
            const body = JSON.parse(created.text) as {
                todo: { id: string; createdDateTime: string; description: string };
            };
            assert.equal(body.todo.id, 'todo-dev');
            assert.equal(body.todo.createdDateTime, fixedCreated);
            assert.equal(body.todo.description, 'time travel');

            const listed = await call(baseUrl, '/dev/execute/todo/getAllTodos', {
                method: 'POST',
                ...jsonBody({ categoryId: 'cat-work' })
            });
            assert.equal(listed.status, 200);
            assert.deepEqual(JSON.parse(listed.text), {
                todoList: [
                    {
                        id: 'todo-dev',
                        description: 'time travel',
                        done: false,
                        createdDateTime: fixedCreated,
                        dueStatus: 'none'
                    }
                ]
            });

            const unknownModule = await call(baseUrl, '/dev/execute/other/createTodo', {
                method: 'POST',
                ...jsonBody({ description: 'x', categoryId: 'cat-work' })
            });
            assert.equal(unknownModule.status, 404);

            const unknownOp = await call(baseUrl, '/dev/execute/todo/noSuchOp', {
                method: 'POST',
                ...jsonBody({})
            });
            assert.equal(unknownOp.status, 404);
        } finally {
            await close();
        }
    });

    it('follows the recorded specs', async () => {
        const { app } = createTodoApp(openTestTodoDb());
        const { baseUrl, close } = await listen(app);
        try {
            const created = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({ name: 'work' })
                })
            );
            assert.equal(created.status, 200);
            const catWork = categoryIdOf(created.text);
            assert.equal(JSON.parse(created.text).category.name, 'work');

            const empty = await call(baseUrl, `/api/todos/all?categoryId=${catWork}`);
            assert.equal(empty.status, 200);
            assert.deepEqual(JSON.parse(empty.text), { todoList: [] });

            const first = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({
                    description: 'buy milk',
                    categoryId: catWork,
                    dueDate: '2026-01-02'
                })
            });
            const second = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({
                    description: 'buy bread',
                    categoryId: catWork,
                    dueDate: '2026-01-01'
                })
            });
            assert.equal(first.status, 200);
            const firstBody = JSON.parse(first.text) as {
                todo: {
                    id: string;
                    description: string;
                    done: boolean;
                    categoryId: string;
                    dueDate?: string;
                };
            };
            const todoA = firstBody.todo.id;
            assert.equal(typeof todoA, 'string');
            assert.ok(todoA.length > 0);
            assert.equal(firstBody.todo.description, 'buy milk');
            assert.equal(firstBody.todo.done, false);
            assert.equal(firstBody.todo.categoryId, catWork);
            assert.equal(firstBody.todo.dueDate, '2026-01-02');
            assert.equal(second.status, 200);
            const todoB = todoIdOf(second.text);

            const listed = JSON.parse(
                (await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text
            ) as {
                todoList: Array<Record<string, unknown> & { createdDateTime?: string }>;
            };
            assert.deepEqual(listedWithoutCreated(listed.todoList), [
                {
                    id: todoB,
                    description: 'buy bread',
                    done: false,
                    dueDate: '2026-01-01',
                    dueStatus: 'overdue'
                },
                {
                    id: todoA,
                    description: 'buy milk',
                    done: false,
                    dueDate: '2026-01-02',
                    dueStatus: 'overdue'
                }
            ]);

            const inbox = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'inbox', categoryId: DEFAULT_CATEGORY_ID })
            });
            assert.equal(inbox.status, 200);
            const inboxId = todoIdOf(inbox.text);
            assert.deepEqual(
                listedWithoutCreated(
                    JSON.parse(
                        (await call(baseUrl, `/api/todos/all?categoryId=${DEFAULT_CATEGORY_ID}`))
                            .text
                    ).todoList
                ),
                [{ id: inboxId, description: 'inbox', done: false, dueStatus: 'none' }]
            );

            assert.equal(
                (await call(baseUrl, `/api/todos/toggle?todoId=${todoA}`, { method: 'PUT' }))
                    .status,
                200
            );
            assert.equal(
                JSON.parse(
                    (await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text
                ).todoList.find((t: { id: string }) => t.id === todoA).done,
                true
            );
            assert.equal(
                (await call(baseUrl, `/api/todos/toggle?todoId=${todoA}`, { method: 'PUT' }))
                    .status,
                200
            );

            const mix = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({ name: 'mix' })
                })
            );
            assert.equal(mix.status, 200);
            const catMix = categoryIdOf(mix.text);
            const openTodo = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'open', categoryId: catMix, dueDate: '2026-02-01' })
            });
            const doneTodo = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'done', categoryId: catMix, dueDate: '2026-02-02' })
            });
            const m1 = todoIdOf(openTodo.text);
            const m2 = todoIdOf(doneTodo.text);
            await call(baseUrl, `/api/todos/toggle?todoId=${m2}`, { method: 'PUT' });
            assert.equal(
                (
                    await call(baseUrl, `/api/todos/toggle-all?categoryId=${catMix}`, {
                        method: 'PUT'
                    })
                ).text,
                ''
            );
            assert.deepEqual(
                listedWithoutCreated(
                    JSON.parse((await call(baseUrl, `/api/todos/all?categoryId=${catMix}`)).text)
                        .todoList
                ),
                [
                    {
                        id: m1,
                        description: 'open',
                        done: true,
                        dueDate: '2026-02-01',
                        dueStatus: 'none'
                    },
                    {
                        id: m2,
                        description: 'done',
                        done: true,
                        dueDate: '2026-02-02',
                        dueStatus: 'none'
                    }
                ]
            );
            await call(baseUrl, `/api/todos/toggle-all?categoryId=${catMix}`, { method: 'PUT' });
            assert.deepEqual(
                JSON.parse(
                    (await call(baseUrl, `/api/todos/all?categoryId=${catMix}`)).text
                ).todoList.map((item: { done: boolean }) => item.done),
                [false, false]
            );

            const updated = await call(baseUrl, '/api/todos/update', {
                method: 'PUT',
                ...jsonBody({ todoId: todoA, description: 'buy oat milk' })
            });
            assert.equal(updated.status, 200);
            assert.equal(updated.text, '');
            assert.deepEqual(
                listedWithoutCreated([
                    JSON.parse(
                        (await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text
                    ).todoList.find((t: { id: string }) => t.id === todoA)
                ]),
                [
                    {
                        id: todoA,
                        description: 'buy oat milk',
                        done: false,
                        dueDate: '2026-01-02',
                        dueStatus: 'overdue'
                    }
                ]
            );

            const clearedDue = await call(baseUrl, '/api/todos/update', {
                method: 'PUT',
                ...jsonBody({ todoId: todoA, description: 'buy oat milk', dueDate: '' })
            });
            assert.equal(clearedDue.status, 200);
            assert.deepEqual(
                listedWithoutCreated([
                    JSON.parse(
                        (await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text
                    ).todoList.find((t: { id: string }) => t.id === todoA)
                ]),
                [
                    {
                        id: todoA,
                        description: 'buy oat milk',
                        done: false,
                        dueStatus: 'none'
                    }
                ]
            );
            await call(baseUrl, '/api/todos/update', {
                method: 'PUT',
                ...jsonBody({
                    todoId: todoA,
                    description: 'buy oat milk',
                    dueDate: '2026-01-02'
                })
            });

            await call(baseUrl, `/api/todos/toggle?todoId=${todoB}`, { method: 'PUT' });
            assert.equal(
                (
                    await call(baseUrl, `/api/todos/clear-done?categoryId=${catWork}`, {
                        method: 'DELETE'
                    })
                ).status,
                200
            );
            assert.deepEqual(
                listedWithoutCreated(
                    JSON.parse((await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text)
                        .todoList
                ),
                [
                    {
                        id: todoA,
                        description: 'buy oat milk',
                        done: false,
                        dueDate: '2026-01-02',
                        dueStatus: 'overdue'
                    }
                ]
            );

            assert.equal(
                (await call(baseUrl, `/api/todos/delete?todoId=${todoA}`, { method: 'DELETE' }))
                    .text,
                ''
            );
            assert.deepEqual(
                JSON.parse((await call(baseUrl, `/api/todos/all?categoryId=${catWork}`)).text),
                {
                    todoList: []
                }
            );

            const missingTodo = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'orphan', categoryId: 'missing' })
            });
            assert.equal(missingTodo.status, 400);
            assert.equal(missingTodo.text, 'category missing does not exist.');

            const missingToggle = await call(baseUrl, '/api/todos/toggle?todoId=no-such', {
                method: 'PUT'
            });
            assert.equal(missingToggle.status, 400);
            assert.equal(missingToggle.text, 'todo with id no-such does not exist.');

            const missingName = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({})
                })
            );
            assert.equal(missingName.status, 400);
            assert.equal(missingName.text, 'name is required.');

            const missingCreate = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ categoryId: catWork })
            });
            assert.equal(missingCreate.status, 400);
            assert.equal(missingCreate.text, 'description is required.');

            const invalidDue = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({
                    description: 'bad due',
                    categoryId: catWork,
                    dueDate: 'xxx'
                })
            });
            assert.equal(invalidDue.status, 400);
            assert.equal(invalidDue.text, 'dueDate is invalid.');

            const missingToggleId = await call(baseUrl, '/api/todos/toggle', { method: 'PUT' });
            assert.equal(missingToggleId.status, 400);
            assert.equal(missingToggleId.text, 'todoId is required.');

            const missingAll = await call(baseUrl, '/api/todos/toggle-all?categoryId=missing', {
                method: 'PUT'
            });
            assert.equal(missingAll.status, 400);
            assert.equal(missingAll.text, 'category missing does not exist.');

            const missingClear = await call(baseUrl, '/api/todos/clear-done?categoryId=missing', {
                method: 'DELETE'
            });
            assert.equal(missingClear.status, 400);
            assert.equal(missingClear.text, 'category missing does not exist.');

            const missingList = await call(baseUrl, '/api/todos/all?categoryId=missing');
            assert.equal(missingList.status, 400);
            assert.equal(missingList.text, 'category missing does not exist.');

            const missingCategoryId = await call(baseUrl, '/api/todos/all');
            assert.equal(missingCategoryId.status, 400);
            assert.equal(missingCategoryId.text, 'categoryId is required.');

            assert.equal(
                (
                    await call(baseUrl, '/api/todos/update', {
                        method: 'PUT',
                        ...jsonBody({ todoId: 'no-such', description: 'gone' })
                    })
                ).status,
                400
            );
            assert.equal(
                (await call(baseUrl, '/api/todos/delete?todoId=no-such', { method: 'DELETE' }))
                    .status,
                200
            );

            const duplicate = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({ name: 'work' })
                })
            );
            assert.equal(duplicate.status, 409);
            assert.match(duplicate.text, /category name work already exists/);

            const renamed = await call(
                baseUrl,
                '/api/category/update',
                withApiKey({
                    method: 'PUT',
                    ...jsonBody({ categoryId: catWork, name: 'office' })
                })
            );
            assert.equal(renamed.status, 200);
            assert.deepEqual(JSON.parse(renamed.text), {
                category: { categoryId: catWork, name: 'office' }
            });

            await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'gone with cat', categoryId: catMix })
            });
            assert.equal(
                (
                    await call(
                        baseUrl,
                        `/api/category/delete?categoryId=${catMix}`,
                        withApiKey({ method: 'DELETE' })
                    )
                ).status,
                200
            );
            const deletedList = await call(baseUrl, `/api/todos/all?categoryId=${catMix}`);
            assert.equal(deletedList.status, 400);
            assert.equal(deletedList.text, `category ${catMix} does not exist.`);
        } finally {
            await close();
        }
    });

    it('dev execute getAllTodos computes dueStatus from call timestamp', async () => {
        const { app } = createTodoApp(openTestTodoDb(), { enableDevExecute: true });
        const { baseUrl, close } = await listen(app);
        try {
            await call(baseUrl, '/dev/execute/todo/createCategory', {
                method: 'POST',
                ...jsonBody({ id: 'cat-due', name: 'due', credential: DEMO_API_KEY })
            });
            await call(baseUrl, '/dev/execute/todo/createTodo', {
                method: 'POST',
                ...jsonBody({
                    id: 'todo-due',
                    description: 'due mid',
                    categoryId: 'cat-due',
                    dueDate: '2026-11-15'
                })
            });

            const overdue = await call(baseUrl, '/dev/execute/todo/getAllTodos', {
                method: 'POST',
                ...jsonBody({
                    categoryId: 'cat-due',
                    timestamp: '2026-11-20T12:00:00.000Z'
                })
            });
            assert.equal(overdue.status, 200);
            assert.equal(JSON.parse(overdue.text).todoList[0].dueStatus, 'overdue');

            const upcoming = await call(baseUrl, '/dev/execute/todo/getAllTodos', {
                method: 'POST',
                ...jsonBody({
                    categoryId: 'cat-due',
                    timestamp: '2026-11-01T12:00:00.000Z'
                })
            });
            assert.equal(upcoming.status, 200);
            assert.equal(JSON.parse(upcoming.text).todoList[0].dueStatus, 'upcoming');
        } finally {
            await close();
        }
    });

    it('lists hardcoded user names and stores free-text assignee', async () => {
        const { app } = createTodoApp(openTestTodoDb());
        const { baseUrl, close } = await listen(app);
        try {
            const names = await call(baseUrl, '/api/users/names');
            assert.equal(names.status, 200);
            assert.deepEqual(JSON.parse(names.text).names, ['Ada', 'Grace', 'Linus', 'Margaret']);

            const createdCategory = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({ name: 'assign' })
                })
            );
            const catAssign = categoryIdOf(createdCategory.text);
            const created = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({
                    description: 'ping someone',
                    categoryId: catAssign,
                    assignee: 'NotOnTheList'
                })
            });
            assert.equal(created.status, 200);
            assert.equal(JSON.parse(created.text).todo.assignee, 'NotOnTheList');

            const listed = JSON.parse(
                (await call(baseUrl, `/api/todos/all?categoryId=${catAssign}`)).text
            ) as { todoList: Array<{ id: string; assignee?: string }> };
            assert.equal(listed.todoList[0]?.assignee, 'NotOnTheList');
        } finally {
            await close();
        }
    });

    it('requires api key for category mutations and redacts credential in live journal', async () => {
        const { app, sqlite } = createTodoApp(openTestTodoDb());
        const { baseUrl, close } = await listen(app);
        try {
            const missing = await call(baseUrl, '/api/category/create', {
                method: 'POST',
                ...jsonBody({ name: 'locked' })
            });
            assert.equal(missing.status, 401);

            const wrong = await call(baseUrl, '/api/category/create', {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    'x-api-key': 'wrong-key'
                },
                body: JSON.stringify({ name: 'locked' })
            });
            assert.equal(wrong.status, 401);

            const ok = await call(
                baseUrl,
                '/api/category/create',
                withApiKey({
                    method: 'POST',
                    ...jsonBody({ name: 'locked' })
                })
            );
            assert.equal(ok.status, 200);
            const catLocked = categoryIdOf(ok.text);

            const todoOk = await call(baseUrl, '/api/todos/create', {
                method: 'POST',
                ...jsonBody({ description: 'no key needed', categoryId: catLocked })
            });
            assert.equal(todoOk.status, 200);

            const journaled = readJournal(sqlite.db).find(
                (row) => row.command === 'createCategory' && row.stage === 'done'
            );
            assert.ok(journaled);
            assert.equal(
                (journaled.bag as { credential?: string }).credential,
                REDACTED_CREDENTIAL
            );
        } finally {
            await close();
        }
    });

    it('keeps credential plain in journal under devExecute', async () => {
        const { app, sqlite } = createTodoApp(openTestTodoDb(), { enableDevExecute: true });
        const { baseUrl, close } = await listen(app);
        try {
            const res = await call(baseUrl, '/dev/execute/todo/createCategory', {
                method: 'POST',
                ...jsonBody({
                    id: 'cat-dev-cred',
                    name: 'devcred',
                    credential: DEMO_API_KEY
                })
            });
            assert.equal(res.status, 200);
            const journaled = readJournal(sqlite.db).find(
                (row) => row.command === 'createCategory' && row.stage === 'done'
            );
            assert.ok(journaled);
            assert.equal((journaled.bag as { credential?: string }).credential, DEMO_API_KEY);
        } finally {
            await close();
        }
    });
});
