import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { journalStages, openTestTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { clearDone } from '../../generated/todo/commands/clearDone.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { toggleTodo } from '../../generated/todo/commands/toggleTodo.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';

describe('command transaction', () => {
    it('rolls back domain writes but keeps journal including error', async () => {
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = openTestTodoDb();
        const baseDeps = {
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

        await createCategory('work', baseDeps, { id: 'cat-work' });
        await createTodo('done item', 'cat-work', undefined, baseDeps, { id: 'todo-done' });
        await toggleTodo('todo-done', baseDeps);

        const failingEffects: TodoEffects = {
            ...effects,
            async clearDone() {
                throw new Error('effect failed');
            }
        };
        const deps = { ...baseDeps, effects: failingEffects };

        await assert.rejects(() => clearDone('cat-work', deps), /effect failed/);

        const items = await lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-done');
        assert.equal(items[0]?.done, true);

        assert.deepEqual(journalStages(db, 'clearDone'), [
            'beforePins',
            'beforeResolve',
            'afterResolve',
            'afterResolve'
        ]);
        const clearRecords = readJournal(db).filter((record) => record.command === 'clearDone');
        assert.equal(clearRecords.length, 4);
        assert.equal(clearRecords[2]?.outcome, 'success');
        assert.equal(clearRecords[3]?.error, 'effect failed');
    });

    it('replay skips rolled-back commands', async () => {
        const sqlite = openTestTodoDb();
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = sqlite;
        const baseDeps = {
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

        await createCategory('work', baseDeps, { id: 'cat-work' });
        await createTodo('done item', 'cat-work', undefined, baseDeps, { id: 'todo-done' });
        await toggleTodo('todo-done', baseDeps);

        const failingEffects: TodoEffects = {
            ...effects,
            async clearDone() {
                throw new Error('effect failed');
            }
        };
        await assert.rejects(
            () => clearDone('cat-work', { ...baseDeps, effects: failingEffects }),
            /effect failed/
        );

        db.prepare('DELETE FROM todos').run();
        db.prepare('DELETE FROM categories').run();

        const { replayAfterResolve } = await import('../../generated/todo/replay.js');
        await replayAfterResolve(readJournal(db), effects);

        const items = await lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-done');
        assert.equal(items[0]?.done, true);
    });
});
