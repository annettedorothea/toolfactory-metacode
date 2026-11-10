import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drainTodoNotifications } from '../../adapters/sqlite/effects.js';
import {
    journalStages,
    openTestTodoDb,
    openTodoDb,
    readJournal
} from '../../adapters/sqlite/todoDb.js';
import { DomainError } from '../../generated/utils/domainError.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo, executeCreateTodo } from '../../generated/todo/commands/createTodo.js';
import { dispatch } from '../../generated/todo/dispatch.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { TodoGateways } from '../../generated/todo/todoGateways.js';
import { BAG_VERSION, type CreateTodoBag } from '../../generated/todo/todoTypes.js';
import { baseDeps, runCmd } from './deps.js';

describe('createTodo', () => {
    it('success: return, row, journal stages', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        drainTodoNotifications();

        const { category } = await runCmd(sqlite, () =>
            createCategory('work', deps, { id: 'cat-work' })
        );
        const result = await runCmd(sqlite, () =>
            createTodo('buy milk', category.categoryId, undefined, deps, { id: 'todo-a' })
        );
        assert.ok(result.todo);
        assert.equal(result.todo.id, 'todo-a');
        assert.equal(result.todo.description, 'buy milk');
        assert.equal(result.todo.done, false);
        assert.equal(result.todo.categoryId, 'cat-work');
        assert.ok(result.todo.createdDateTime);

        const items = await sqlite.lookups.itemsByCategory('cat-work');
        assert.equal(items.length, 1);
        assert.equal(items[0]?.id, 'todo-a');

        assert.deepEqual(journalStages(sqlite.db, 'createTodo'), [
            'beforePins',
            'beforeResolve',
            'afterResolve',
            'beforeReturn'
        ]);
        const records = readJournal(sqlite.db).filter((record) => record.command === 'createTodo');
        assert.equal(records[2]?.outcome, 'success');
        assert.equal(records[2]?.bagVersion, 'v1');
        assert.equal(records[2]?.appVersion, '0.0.1');
        assert.deepEqual((records[3]?.bag as { todo?: { id: string } }).todo?.id, 'todo-a');

        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual(drainTodoNotifications(), [{ description: 'buy milk' }]);
    });

    it('unknown category rejects before a row is written', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        drainTodoNotifications();

        await assert.rejects(
            () => runCmd(sqlite, () => createTodo('orphan', 'missing', undefined, deps)),
            (err: unknown) => {
                assert.ok(err instanceof DomainError);
                assert.equal(err.kind, 'invalid');
                assert.equal(err.message, 'category missing does not exist.');
                return true;
            }
        );
        assert.equal((await sqlite.lookups.itemsByCategory('missing')).length, 0);
        assert.equal(
            readJournal(sqlite.db).some((record) => record.stage === 'beforeReturn'),
            false
        );
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(drainTodoNotifications().length, 0);
    });

    it('entity id and createdDateTime come from CallOptions id/timestamp', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        const fixedTs = '2020-01-01T00:00:00.000Z';

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        const viaOptions = await runCmd(sqlite, () =>
            createTodo('from-options', 'cat-work', undefined, deps, {
                id: 'todo-pinned',
                timestamp: fixedTs
            })
        );
        assert.equal(viaOptions.todo.id, 'todo-pinned');
        assert.equal(viaOptions.todo.createdDateTime, fixedTs);

        const bag: CreateTodoBag = {
            id: 'todo-dispatch',
            timestamp: '2019-06-15T12:00:00.000Z',
            bagVersion: BAG_VERSION,
            description: 'from-dispatch',
            categoryId: 'cat-work'
        };
        const viaDispatch = (await runCmd(sqlite, () => dispatch('createTodo', bag, deps))) as {
            todo: { id: string; createdDateTime: string };
        };
        assert.equal(viaDispatch.todo.id, 'todo-dispatch');
        assert.equal(viaDispatch.todo.createdDateTime, '2019-06-15T12:00:00.000Z');

        const viaExecute = await runCmd(sqlite, () =>
            executeCreateTodo(
                {
                    id: 'todo-execute',
                    timestamp: '2018-01-01T00:00:00.000Z',
                    bagVersion: BAG_VERSION,
                    description: 'from-execute',
                    categoryId: 'cat-work'
                },
                deps
            )
        );
        assert.equal(viaExecute.todo.id, 'todo-execute');
        assert.equal(viaExecute.todo.createdDateTime, '2018-01-01T00:00:00.000Z');
    });

    it('stores translated description from the gateway', async () => {
        const gateways: TodoGateways = {
            async translateToGerman(description) {
                return { translatedText: `DE:${description}` };
            }
        };
        const sqlite = openTodoDb(':memory:', { gateways });
        const deps = baseDeps(sqlite);

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        const result = await runCmd(sqlite, () =>
            createTodo('buy milk', 'cat-work', undefined, deps, { id: 'todo-tr' })
        );
        assert.equal(result.todo.description, 'DE:buy milk');
    });

    it('rejects gateway stubs when simulation is off', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite, { devExecute: true });

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        await assert.rejects(
            () =>
                runCmd(sqlite, () =>
                    executeCreateTodo(
                        {
                            id: 'todo-stub',
                            timestamp: '2020-01-01T00:00:00.000Z',
                            bagVersion: BAG_VERSION,
                            description: 'buy milk',
                            categoryId: 'cat-work',
                            translation: { translatedText: 'Milch kaufen' }
                        },
                        deps
                    )
                ),
            (err: unknown) => {
                assert.ok(err instanceof Error);
                assert.equal(
                    err.message,
                    'gateway stub present but simulation is off: translation'
                );
                return true;
            }
        );
    });

    it('uses translation stub when simulation is on', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite, { simulation: true, devExecute: true });

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        const result = await runCmd(sqlite, () =>
            executeCreateTodo(
                {
                    id: 'todo-sim',
                    timestamp: '2020-01-01T00:00:00.000Z',
                    bagVersion: BAG_VERSION,
                    description: 'buy milk',
                    categoryId: 'cat-work',
                    translation: { translatedText: 'Milch kaufen' }
                },
                deps
            )
        );
        assert.equal(result.todo.description, 'Milch kaufen');
    });

    it('keeps todo when spawned notification fails', async () => {
        const sqlite = openTestTodoDb();
        const failingEffects: TodoEffects = {
            ...sqlite.effects,
            async recordTodoCreatedNotification() {
                throw new Error('notify failed');
            }
        };
        const deps = baseDeps(sqlite, { effects: failingEffects });

        await runCmd(sqlite, () => createCategory('work', deps, { id: 'cat-work' }));
        const result = await runCmd(sqlite, () =>
            createTodo('keep me', 'cat-work', undefined, deps, { id: 'todo-keep' })
        );
        assert.equal(result.todo.id, 'todo-keep');
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 1);

        await new Promise((resolve) => setImmediate(resolve));
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 1);
    });
});
