import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearProjection, openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { replayAfterResolve } from '../../generated/todo/replay.js';

describe('replay', () => {
    it('rebuilds category and todo from afterResolve records', async () => {
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = openTodoDb();
        const deps = { lookups, effects, gateways, journal, transaction, uuid, now };

        await createCategory('work', deps);
        await createTodo('buy milk', 'work', 'todo-a', deps);

        clearProjection(db);
        assert.equal((await lookups.itemsByCategory('work')).length, 0);

        await replayAfterResolve(readJournal(db), effects);

        const items = await lookups.itemsByCategory('work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-a');
        assert.equal(items[0]?.description, 'buy milk');
        assert.equal(items[0]?.done, false);
    });
});
