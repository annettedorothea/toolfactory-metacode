import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTodoApp } from './app.js';
import { openTodoDb } from '../sqlite/todoDb.js';

async function call(
    app: ReturnType<typeof createTodoApp>['app'],
    path: string,
    init?: RequestInit
): Promise<{ status: number; text: string }> {
    const res = await app.request(path, init);
    return { status: res.status, text: await res.text() };
}

function jsonBody(value: unknown): RequestInit {
    return {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(value)
    };
}

describe('todo http api', () => {
    it('dev execute is off by default', async () => {
        const { app } = createTodoApp(openTodoDb());
        const res = await call(app, '/dev/execute/todo/createTodo', {
            method: 'POST',
            ...jsonBody({
                description: 'nope',
                categoryId: 'work',
                todoId: 'x',
                createdDateTime: '2020-01-01T00:00:00.000Z'
            })
        });
        assert.equal(res.status, 404);
    });

    it('dev execute runs ops with fixed pins when enabled', async () => {
        const { app } = createTodoApp(openTodoDb(), { enableDevExecute: true });
        const fixedCreated = '2019-06-15T12:00:00.000Z';

        const category = await call(app, '/dev/execute/todo/createCategory', {
            method: 'POST',
            ...jsonBody({ categoryId: 'work' })
        });
        assert.equal(category.status, 200);

        const created = await call(app, '/dev/execute/todo/createTodo', {
            method: 'POST',
            ...jsonBody({
                description: 'time travel',
                categoryId: 'work',
                todoId: 'todo-dev',
                createdDateTime: fixedCreated
            })
        });
        assert.equal(created.status, 200);
        const body = JSON.parse(created.text) as {
            todo: { id: string; createdDateTime: string; description: string };
        };
        assert.equal(body.todo.id, 'todo-dev');
        assert.equal(body.todo.createdDateTime, fixedCreated);
        assert.equal(body.todo.description, 'time travel');

        const listed = await call(app, '/dev/execute/todo/getAllTodos', {
            method: 'POST',
            ...jsonBody({ categoryId: 'work' })
        });
        assert.equal(listed.status, 200);
        assert.deepEqual(JSON.parse(listed.text), {
            todoList: [{ id: 'todo-dev', description: 'time travel', done: false }]
        });

        const unknownModule = await call(app, '/dev/execute/other/createTodo', {
            method: 'POST',
            ...jsonBody({ description: 'x', categoryId: 'work' })
        });
        assert.equal(unknownModule.status, 404);

        const unknownOp = await call(app, '/dev/execute/todo/noSuchOp', {
            method: 'POST',
            ...jsonBody({})
        });
        assert.equal(unknownOp.status, 404);
    });

    it('follows the recorded specs', async () => {
        const { app } = createTodoApp(openTodoDb());

        const created = await call(app, '/api/category/create', {
            method: 'POST',
            ...jsonBody({ categoryId: 'work' })
        });
        assert.equal(created.status, 200);
        assert.deepEqual(JSON.parse(created.text), { category: { categoryId: 'work' } });

        const empty = await call(app, '/api/todos/all?categoryId=work');
        assert.equal(empty.status, 200);
        assert.deepEqual(JSON.parse(empty.text), { todoList: [] });

        const first = await call(app, '/api/todos/create?uuid=todo-a', {
            method: 'POST',
            ...jsonBody({ description: 'buy milk', categoryId: 'work' })
        });
        const second = await call(app, '/api/todos/create?uuid=todo-b', {
            method: 'POST',
            ...jsonBody({ description: 'buy bread', categoryId: 'work' })
        });
        assert.equal(first.status, 200);
        const firstBody = JSON.parse(first.text) as {
            todo: { id: string; description: string; done: boolean; categoryId: string };
        };
        assert.equal(firstBody.todo.id, 'todo-a');
        assert.equal(firstBody.todo.description, 'buy milk');
        assert.equal(firstBody.todo.done, false);
        assert.equal(firstBody.todo.categoryId, 'work');
        assert.equal(second.status, 200);
        assert.equal(JSON.parse(second.text).todo.id, 'todo-b');

        const listed = JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text) as {
            todoList: Array<{ id: string; description: string; done: boolean }>;
        };
        assert.deepEqual(listed.todoList, [
            { id: 'todo-a', description: 'buy milk', done: false },
            { id: 'todo-b', description: 'buy bread', done: false }
        ]);

        const inbox = await call(app, '/api/todos/create?uuid=def-1', {
            method: 'POST',
            ...jsonBody({ description: 'inbox', categoryId: 'defaultCategory' })
        });
        assert.equal(inbox.status, 200);
        assert.equal(JSON.parse(inbox.text).todo.id, 'def-1');
        assert.deepEqual(
            JSON.parse((await call(app, '/api/todos/all?categoryId=defaultCategory')).text),
            {
                todoList: [{ id: 'def-1', description: 'inbox', done: false }]
            }
        );

        assert.equal(
            (await call(app, '/api/todos/toggle?id=todo-a', { method: 'PUT' })).status,
            200
        );
        assert.equal(
            JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text).todoList[0].done,
            true
        );
        assert.equal(
            (await call(app, '/api/todos/toggle?id=todo-a', { method: 'PUT' })).status,
            200
        );
        assert.equal(
            JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text).todoList[0].done,
            false
        );

        const mix = await call(app, '/api/category/create', {
            method: 'POST',
            ...jsonBody({ categoryId: 'mix' })
        });
        assert.equal(mix.status, 200);
        await call(app, '/api/todos/create?uuid=m1', {
            method: 'POST',
            ...jsonBody({ description: 'open', categoryId: 'mix' })
        });
        await call(app, '/api/todos/create?uuid=m2', {
            method: 'POST',
            ...jsonBody({ description: 'done', categoryId: 'mix' })
        });
        await call(app, '/api/todos/toggle?id=m2', { method: 'PUT' });
        assert.equal(
            (await call(app, '/api/todos/toggle-all?categoryId=mix', { method: 'PUT' })).text,
            ''
        );
        assert.deepEqual(
            JSON.parse((await call(app, '/api/todos/all?categoryId=mix')).text).todoList,
            [
                { id: 'm1', description: 'open', done: true },
                { id: 'm2', description: 'done', done: true }
            ]
        );
        await call(app, '/api/todos/toggle-all?categoryId=mix', { method: 'PUT' });
        assert.deepEqual(
            JSON.parse((await call(app, '/api/todos/all?categoryId=mix')).text).todoList.map(
                (item: { done: boolean }) => item.done
            ),
            [false, false]
        );

        const updated = await call(app, '/api/todos/update', {
            method: 'PUT',
            ...jsonBody({ id: 'todo-a', description: 'buy oat milk' })
        });
        assert.equal(updated.status, 200);
        assert.equal(updated.text, '');
        assert.deepEqual(
            JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text).todoList[0],
            {
                id: 'todo-a',
                description: 'buy oat milk',
                done: false
            }
        );

        await call(app, '/api/todos/toggle?id=todo-b', { method: 'PUT' });
        assert.equal(
            (await call(app, '/api/todos/clear-done?categoryId=work', { method: 'DELETE' })).status,
            200
        );
        assert.deepEqual(JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text), {
            todoList: [{ id: 'todo-a', description: 'buy oat milk', done: false }]
        });

        assert.equal(
            (await call(app, '/api/todos/delete?id=todo-a', { method: 'DELETE' })).text,
            ''
        );
        assert.deepEqual(JSON.parse((await call(app, '/api/todos/all?categoryId=work')).text), {
            todoList: []
        });

        const missingTodo = await call(app, '/api/todos/create', {
            method: 'POST',
            ...jsonBody({ description: 'orphan', categoryId: 'missing' })
        });
        assert.equal(missingTodo.status, 400);
        assert.equal(missingTodo.text, 'category missing does not exist.');

        const missingToggle = await call(app, '/api/todos/toggle?id=no-such', { method: 'PUT' });
        assert.equal(missingToggle.status, 400);
        assert.equal(missingToggle.text, 'todo with id no-such does not exist.');

        const missingAll = await call(app, '/api/todos/toggle-all?categoryId=missing', {
            method: 'PUT'
        });
        assert.equal(missingAll.status, 400);
        assert.equal(missingAll.text, 'category missing does not exist.');

        const missingClear = await call(app, '/api/todos/clear-done?categoryId=missing', {
            method: 'DELETE'
        });
        assert.equal(missingClear.status, 400);
        assert.equal(missingClear.text, 'category missing does not exist.');

        assert.deepEqual(JSON.parse((await call(app, '/api/todos/all?categoryId=missing')).text), {
            todoList: null
        });

        assert.equal(
            (
                await call(app, '/api/todos/update', {
                    method: 'PUT',
                    ...jsonBody({ id: 'no-such', description: 'gone' })
                })
            ).status,
            200
        );
        assert.equal(
            (await call(app, '/api/todos/delete?id=no-such', { method: 'DELETE' })).status,
            200
        );

        const duplicate = await call(app, '/api/category/create', {
            method: 'POST',
            ...jsonBody({ categoryId: 'work' })
        });
        assert.equal(duplicate.status, 409);
        assert.match(duplicate.text, /category work already exists/);
    });
});
