import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { journalStages, openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { DomainError } from '../../generated/utils/domainError.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';

describe('createTodo', () => {
    it('success: return, row, journal stages', async () => {
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = openTodoDb();
        const deps = { lookups, effects, gateways, journal, transaction, uuid, now };

        await createCategory('work', deps);
        const result = await createTodo('buy milk', 'work', 'todo-a', deps);
        assert.ok(result.todo);
        assert.equal(result.todo.id, 'todo-a');
        assert.equal(result.todo.description, 'buy milk');
        assert.equal(result.todo.done, false);
        assert.equal(result.todo.categoryId, 'work');
        assert.ok(result.todo.createdDateTime);

        const items = await lookups.itemsByCategory('work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-a');

        assert.deepEqual(journalStages(db, 'createTodo'), [
            'beforePins',
            'beforeResolve',
            'afterResolve',
            'beforeReturn'
        ]);
        const records = readJournal(db).filter((record) => record.command === 'createTodo');
        assert.equal(records[2]?.outcome, 'success');
        assert.equal(records[2]?.bagVersion, 'v1');
        assert.equal(records[2]?.appVersion, '0.0.1');
        assert.deepEqual((records[3]?.bag as { todo?: { id: string } }).todo?.id, 'todo-a');
    });

    it('unknown category rejects before a row is written', async () => {
        const { db, lookups, effects, gateways, journal, transaction, uuid, now } = openTodoDb();
        const deps = { lookups, effects, gateways, journal, transaction, uuid, now };

        await assert.rejects(
            () => createTodo('orphan', 'missing', undefined, deps),
            (err: unknown) => {
                assert.ok(err instanceof DomainError);
                assert.equal(err.kind, 'invalid');
                assert.equal(err.message, 'category missing does not exist.');
                return true;
            }
        );
        assert.equal((await lookups.itemsByCategory('missing')).length, 0);
        assert.equal(
            readJournal(db).some((record) => record.stage === 'beforeReturn'),
            false
        );
    });
});
