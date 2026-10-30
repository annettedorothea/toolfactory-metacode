import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { listTodos } from '../../generated/todo/queries/listTodos.js';

describe('listTodos', () => {
    it('with categoryId: items in category, no journal', async () => {
        const { db, lookups, effects } = openTodoDb();

        await effects.addCategory({ categoryId: 'inbox', description: 'Inbox' });
        await effects.addTodo({
            todoId: 't1',
            description: 'a',
            done: false,
            categoryId: 'inbox',
            createdAt: '2024-01-01T00:00:00.000Z'
        });
        await effects.addTodo({
            todoId: 't2',
            description: 'b',
            done: false,
            createdAt: '2024-01-01T00:00:00.000Z'
        });

        const listed = await listTodos('inbox', { lookups });
        assert.equal(listed.items.length, 1);
        assert.equal(listed.items[0]?.description, 'a');
        assert.equal(listed.items[0]?.todoId, 't1');
        assert.equal(readJournal(db).length, 0);
    });

    it('without categoryId: only uncategorized', async () => {
        const { lookups, effects } = openTodoDb();

        await effects.addCategory({ categoryId: 'inbox', description: 'Inbox' });
        await effects.addTodo({
            todoId: 't1',
            description: 'a',
            done: false,
            categoryId: 'inbox',
            createdAt: '2024-01-01T00:00:00.000Z'
        });
        await effects.addTodo({
            todoId: 't2',
            description: 'b',
            done: false,
            createdAt: '2024-01-01T00:00:00.000Z'
        });

        const listed = await listTodos(undefined, { lookups });
        assert.equal(listed.items.length, 1);
        assert.equal(listed.items[0]?.todoId, 't2');
        assert.equal(listed.items[0]?.categoryId, undefined);
    });
});
