import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearProjection, openTestTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { replayAfterResolve } from '../../generated/todo/replay.js';
import { baseDeps, runCmd } from './deps.js';

describe('replay', () => {
    it('rebuilds category and todo from afterResolve records', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        await runCmd(sqlite, () =>
            createTodo('buy milk', 'cat-work', undefined, deps, { id: 'todo-a' })
        );

        clearProjection(sqlite.db);
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 0);

        await replayAfterResolve(readJournal(sqlite.db), sqlite.effects);

        const items = await sqlite.lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-a');
        assert.equal(items[0]?.description, 'buy milk');
        assert.equal(items[0]?.done, false);
    });
});
