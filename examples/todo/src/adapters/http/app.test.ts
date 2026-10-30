import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTodoApp } from './app.js';
import { openTodoDb } from '../sqlite/todoDb.js';

describe('todo http api', () => {
    it('POST /categories → 201 body', async () => {
        const { app } = createTodoApp(openTodoDb());
        const res = await app.request('/categories', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ categoryId: 'inbox' })
        });
        assert.equal(res.status, 201);
        const body = (await res.json()) as { categoryId: string };
        assert.equal(body.categoryId, 'inbox');
    });

    it('POST /todos → 201 body', async () => {
        const { app, sqlite } = createTodoApp(openTodoDb());
        await sqlite.effects.addCategory({ categoryId: 'inbox' });

        const res = await app.request('/todos', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ description: 'buy milk', categoryId: 'inbox' })
        });
        assert.equal(res.status, 201);
        const body = (await res.json()) as {
            todoId: string;
            description: string;
            done: boolean;
            createdAt: string;
        };
        assert.equal(body.description, 'buy milk');
        assert.equal(body.done, false);
        assert.ok(body.todoId);
        assert.ok(body.createdAt);
    });

    it('GET /todos → 200 items', async () => {
        const { app, sqlite } = createTodoApp(openTodoDb());
        await sqlite.effects.addCategory({ categoryId: 'inbox' });
        await sqlite.effects.addTodo({
            todoId: 't1',
            description: 'a',
            done: false,
            categoryId: 'inbox',
            createdAt: '2024-01-01T00:00:00.000Z'
        });

        const res = await app.request('/todos?categoryId=inbox');
        assert.equal(res.status, 200);
        const body = (await res.json()) as { items: Array<{ description: string }> };
        assert.equal(body.items.length, 1);
        assert.equal(body.items[0]?.description, 'a');
    });

    it('POST /todos unknown category → 404 DomainError body', async () => {
        const { app } = createTodoApp(openTodoDb());
        const res = await app.request('/todos', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ description: 'orphan', categoryId: 'missing' })
        });
        assert.equal(res.status, 404);
        const body = (await res.json()) as {
            kind: string;
            message: string;
            requestId: string;
            timestamp: string;
        };
        assert.equal(body.kind, 'missing');
        assert.match(body.message, /Unknown category/);
        assert.ok(body.requestId);
        assert.ok(body.timestamp);
    });
});
