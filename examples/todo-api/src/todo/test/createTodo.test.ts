import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { journalStages, openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { DomainError } from '../../generated/utils/domainError.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo, executeCreateTodo } from '../../generated/todo/commands/createTodo.js';
import { dispatch } from '../../generated/todo/dispatch.js';
import { BAG_VERSION, type CreateTodoBag } from '../../generated/todo/todoTypes.js';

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

    it('fixed pins via CallOptions and dispatch', async () => {
        const { lookups, effects, gateways, journal, transaction, uuid, now } = openTodoDb();
        const deps = { lookups, effects, gateways, journal, transaction, uuid, now };
        const fixedCreated = '2020-01-02T03:04:05.000Z';

        await createCategory('work', deps);
        const viaOptions = await createTodo('pinned', 'work', undefined, deps, {
            id: 'bag-1',
            timestamp: '2020-01-01T00:00:00.000Z',
            pins: { createdDateTime: fixedCreated, todoId: 'todo-pinned' }
        });
        assert.equal(viaOptions.todo.id, 'todo-pinned');
        assert.equal(viaOptions.todo.createdDateTime, fixedCreated);

        const bag: CreateTodoBag = {
            id: 'bag-2',
            timestamp: '2020-01-01T00:00:00.000Z',
            bagVersion: BAG_VERSION,
            description: 'from-dispatch',
            categoryId: 'work',
            createdDateTime: '2019-06-15T12:00:00.000Z',
            todoId: 'todo-dispatch'
        };
        const viaDispatch = (await dispatch('createTodo', bag, deps)) as {
            todo: { id: string; createdDateTime: string };
        };
        assert.equal(viaDispatch.todo.id, 'todo-dispatch');
        assert.equal(viaDispatch.todo.createdDateTime, '2019-06-15T12:00:00.000Z');

        const viaExecute = await executeCreateTodo(
            {
                id: 'bag-3',
                timestamp: '2020-01-01T00:00:00.000Z',
                bagVersion: BAG_VERSION,
                description: 'from-execute',
                categoryId: 'work',
                createdDateTime: '2018-01-01T00:00:00.000Z',
                todoId: 'todo-execute'
            },
            deps
        );
        assert.equal(viaExecute.todo.id, 'todo-execute');
        assert.equal(viaExecute.todo.createdDateTime, '2018-01-01T00:00:00.000Z');
    });
});
