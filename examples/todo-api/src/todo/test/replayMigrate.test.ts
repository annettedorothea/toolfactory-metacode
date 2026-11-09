import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearProjection, openTestTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { replayAfterResolve } from '../../generated/todo/replay.js';

describe('replay', () => {
    it('rebuilds category and todo from afterResolve records', async () => {
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = openTestTodoDb();
        const deps = {
            lookups,
            effects,
            gateways,
            journal,
            transaction,
            uuid,
            now,
            simulation: false,
            devExecute: false
        };

        await createCategory('work', deps, { id: 'cat-work' });
        await createTodo('buy milk', 'cat-work', undefined, deps, { id: 'todo-a' });

        clearProjection(db);
        assert.equal((await lookups.itemsByCategory('cat-work')).length, 0);

        await replayAfterResolve(readJournal(db), effects);

        const items = await lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-a');
        assert.equal(items[0]?.description, 'buy milk');
        assert.equal(items[0]?.done, false);
    });
});
