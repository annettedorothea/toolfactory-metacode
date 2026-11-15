import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { journalStages, openTestTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { clearDone } from '../../generated/todo/commands/clearDone.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { toggleTodo } from '../../generated/todo/commands/toggleTodo.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import { DEMO_API_KEY } from '../demoApiKey.js';
import { baseDeps } from './deps.js';

describe('command transaction', () => {
    it('rolls back domain writes but keeps journal including error', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);

        await createCategory('work', deps, { id: 'cat-work', credential: DEMO_API_KEY });
        await createTodo('done item', 'cat-work', undefined, undefined, deps, { id: 'todo-done' });
        await toggleTodo('todo-done', deps);

        const failingEffects: TodoEffects = {
            ...sqlite.effects,
            async clearDone() {
                throw new Error('effect failed');
            }
        };
        const failingDeps = baseDeps(sqlite, { effects: failingEffects });

        await assert.rejects(() => clearDone('cat-work', failingDeps), /effect failed/);

        const items = await sqlite.lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-done');
        assert.equal(items[0]?.done, true);

        assert.deepEqual(journalStages(sqlite.db, 'clearDone'), [
            'beforePins',
            'beforeResolve',
            'afterResolve',
            'afterResolve'
        ]);
        const clearRecords = readJournal(sqlite.db).filter(
            (record) => record.command === 'clearDone'
        );
        assert.equal(clearRecords.length, 4);
        assert.equal(clearRecords[2]?.outcome, 'success');
        assert.equal(clearRecords[3]?.error, 'effect failed');
    });

    for (const failingFirst of [false, true]) {
        it(`a concurrent failing command does not roll back a healthy one (failing ${failingFirst ? 'first' : 'second'})`, async () => {
            const sqlite = openTestTodoDb();
            const deps = baseDeps(sqlite);
            await createCategory('work', deps, { id: 'cat-work', credential: DEMO_API_KEY });
            const ok = () =>
                createTodo('ok', 'cat-work', undefined, undefined, deps, { id: 'todo-ok' });
            const bad = () =>
                createTodo('bad', 'missing', undefined, undefined, deps, { id: 'todo-bad' });

            const [first, second] = await Promise.allSettled(
                failingFirst ? [bad(), ok()] : [ok(), bad()]
            );
            const [okResult, badResult] = failingFirst ? [second, first] : [first, second];

            assert.equal(okResult?.status, 'fulfilled');
            assert.equal(badResult?.status, 'rejected');
            const ids = (await sqlite.lookups.itemsByCategory('cat-work')).map((t) => t.id);
            assert.deepEqual(ids, ['todo-ok']);
        });
    }
});
