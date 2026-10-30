import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { journalStages, openTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { DomainError } from '../../generated/utils/domainError.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';

describe('createTodo', () => {
    it('success with category: return, todo row, journal stages', async () => {
        const { db, lookups, effects, gateways, journal } = openTodoDb();
        const deps = { lookups, effects, gateways, journal };

        await effects.addCategory({ categoryId: 'inbox', description: 'Inbox' });

        const result = await createTodo('buy milk', 'inbox', deps);
        assert.ok(result);

        assert.equal(result.description, 'buy milk');
        assert.equal(result.done, false);
        assert.ok(result.todoId);
        assert.ok(result.createdAt);

        const items = await lookups.byCategory('inbox');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.todoId, result.todoId);
        assert.equal(items[0]?.description, 'buy milk');
        assert.equal(items[0]?.done, false);
        assert.equal(items[0]?.createdAt, result.createdAt);
        assert.equal(items[0]?.categoryId, 'inbox');

        assert.deepEqual(journalStages(db, 'createTodo'), [
            'beforeInit',
            'beforeChoose',
            'beforeEffects',
            'afterEffects'
        ]);
        const createRecords = readJournal(db).filter((r) => r.command === 'createTodo');
        assert.equal(createRecords[2]?.outcome, 'success');
        assert.equal(createRecords[2]?.error, undefined);
        assert.equal(createRecords[3]?.stage, 'afterEffects');
        assert.deepEqual(createRecords[3]?.returns, { addTodo: result });
        assert.equal(createRecords[2]?.version, 'v2');
        assert.equal(
            readJournal(db).some((r) => r.command !== 'createTodo'),
            false
        );
    });

    it('success without category: lands in uncategorized', async () => {
        const { lookups, effects, gateways, journal } = openTodoDb();
        const deps = { lookups, effects, gateways, journal };

        const result = await createTodo('loose end', undefined, deps);
        assert.ok(result);
        const items = await lookups.byCategory(undefined);
        assert.equal(items.length, 1);
        assert.equal(items[0]?.todoId, result.todoId);
        assert.equal(items[0]?.categoryId, undefined);
    });

    it('exception: no todo, journal error at beforeEffects', async () => {
        const { db, lookups, effects, gateways, journal } = openTodoDb();
        const deps = { lookups, effects, gateways, journal };

        await assert.rejects(
            () => createTodo('orphan', 'missing', deps),
            (err: unknown) => {
                assert.ok(err instanceof DomainError);
                assert.equal(err.kind, 'missing');
                assert.match(err.message, /Unknown category/);
                return true;
            }
        );

        assert.equal((await lookups.byCategory('missing')).length, 0);
        assert.deepEqual(
            readJournal(db).map((r) => ({
                op: r.command,
                stage: r.stage,
                error: !!r.error
            })),
            [
                { op: 'createTodo', stage: 'beforeInit', error: false },
                { op: 'createTodo', stage: 'beforeChoose', error: false },
                { op: 'createTodo', stage: 'beforeEffects', error: true }
            ]
        );
        assert.match(String(readJournal(db)[2]?.error), /Unknown category/);
    });
});
