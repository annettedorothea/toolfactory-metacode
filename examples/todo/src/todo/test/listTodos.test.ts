import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { listTodos } from '../../generated/todo/reads/listTodos.js';

describe('listTodos', () => {
    it('return items, no journal, uses views', async () => {
        const { db, views, effects } = openTodoDb();

        await effects.addCategory({ categoryId: 'inbox' });
        await effects.addTodo({
            todoId: 't1',
            description: 'a',
            done: false,
            categoryId: 'inbox',
            createdAt: '2024-01-01T00:00:00.000Z'
        });

        const listed = await listTodos('inbox', { views });
        assert.equal(listed.items.length, 1);
        assert.equal(listed.items[0]?.description, 'a');
        assert.equal(listed.items[0]?.todoId, 't1');
        assert.equal(readJournal(db).length, 0);
    });
});
