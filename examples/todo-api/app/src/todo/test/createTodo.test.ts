import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drainLogs } from '../../adapters/logging/effects.js';
import { drainTodoNotifications } from '../../adapters/sqlite/effects.js';
import { journalStages, openTestTodoDb, readJournal } from '../../adapters/sqlite/todoDb.js';
import { DomainError } from '../../generated/utils/domainError.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo, executeCreateTodo } from '../../generated/todo/commands/createTodo.js';
import { dispatch } from '../../generated/todo/dispatch.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import { BAG_VERSION, type CreateTodoBag } from '../../generated/todo/todoTypes.js';
import { adminAuth, adminCredential } from './testAuth.js';
import { baseDeps } from './deps.js';

describe('createTodo', () => {
    it('success: return, row, journal stages', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        drainTodoNotifications();
        drainLogs();

        const { category } = await createCategory('work', deps, {
            id: 'cat-work',
            credential: adminCredential
        });
        const result = await createTodo('buy milk', category.categoryId, undefined, 'admin', deps, {
            id: 'todo-a',
            credential: adminCredential
        });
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
            'start',
            'pinned',
            'resolved',
            'done'
        ]);
        const records = readJournal(sqlite.db).filter((record) => record.command === 'createTodo');
        assert.equal(records[2]?.outcome, 'success');
        assert.equal(records[2]?.bagVersion, 'v1');
        assert.equal(records[2]?.appVersion, '0.0.1');
        assert.deepEqual((records[3]?.bag as { todo?: { id: string } }).todo?.id, 'todo-a');

        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual(drainTodoNotifications(), [{ description: 'buy milk' }]);
        assert.deepEqual(drainLogs(), [{ description: 'buy milk' }]);
    });

    it('invalid dueDate rejects before a row is written', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);

        await createCategory('work', deps, { id: 'cat-work', credential: adminCredential });
        await assert.rejects(
            () => createTodo('bad due', 'cat-work', 'xxx', 'admin', deps, adminAuth),
            (err: unknown) => {
                assert.ok(err instanceof DomainError);
                assert.equal(err.kind, 'invalid');
                assert.equal(err.message, 'dueDate is invalid.');
                return true;
            }
        );
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 0);
    });

    it('unknown category rejects before a row is written', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        drainTodoNotifications();
        drainLogs();

        await assert.rejects(
            () => createTodo('orphan', 'missing', undefined, 'admin', deps, adminAuth),
            (err: unknown) => {
                assert.ok(err instanceof DomainError);
                assert.equal(err.kind, 'invalid');
                assert.equal(err.message, 'category missing does not exist.');
                return true;
            }
        );
        assert.equal((await sqlite.lookups.itemsByCategory('missing')).length, 0);
        assert.equal(
            readJournal(sqlite.db).some((record) => record.stage === 'done'),
            false
        );
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(drainTodoNotifications().length, 0);
        assert.equal(drainLogs().length, 0);
    });

    it('entity id and createdDateTime come from CallOptions id/timestamp', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite);
        const fixedTs = '2020-01-01T00:00:00.000Z';

        await createCategory('work', deps, { id: 'cat-work', credential: adminCredential });
        const viaOptions = await createTodo('from-options', 'cat-work', undefined, 'admin', deps, {
            id: 'todo-pinned',
            timestamp: fixedTs,
            credential: adminCredential
        });
        assert.equal(viaOptions.todo.id, 'todo-pinned');
        assert.equal(viaOptions.todo.createdDateTime, fixedTs);

        const bag: CreateTodoBag = {
            id: 'todo-dispatch',
            timestamp: '2019-06-15T12:00:00.000Z',
            bagVersion: BAG_VERSION,
            description: 'from-dispatch',
            categoryId: 'cat-work',
            assignee: 'admin',
            credential: adminCredential
        };
        const viaDispatch = (await dispatch('createTodo', bag, deps)) as {
            todo: { id: string; createdDateTime: string };
        };
        assert.equal(viaDispatch.todo.id, 'todo-dispatch');
        assert.equal(viaDispatch.todo.createdDateTime, '2019-06-15T12:00:00.000Z');

        const viaExecute = await executeCreateTodo(
            {
                id: 'todo-execute',
                timestamp: '2018-01-01T00:00:00.000Z',
                bagVersion: BAG_VERSION,
                description: 'from-execute',
                categoryId: 'cat-work',
                assignee: 'admin',
                credential: adminCredential
            },
            deps
        );
        assert.equal(viaExecute.todo.id, 'todo-execute');
        assert.equal(viaExecute.todo.createdDateTime, '2018-01-01T00:00:00.000Z');
    });

    it('spawned commands inherit timestamp and credential', async () => {
        const sqlite = openTestTodoDb();
        const deps = baseDeps(sqlite, { devExecute: true });
        const fixedTs = '2026-11-11T09:30:00.000Z';

        await createCategory('work', deps, { id: 'cat-work', credential: adminCredential });
        await createTodo('buy milk', 'cat-work', undefined, 'admin', deps, {
            id: 'todo-pinned-ctx',
            timestamp: fixedTs,
            credential: adminCredential
        });
        await new Promise((resolve) => setImmediate(resolve));

        const children = readJournal(sqlite.db).filter(
            (record) =>
                record.stage === 'start' &&
                (record.command === 'notifyTodoCreated' || record.module === 'logging')
        );
        assert.equal(children.length, 2);
        for (const record of children) {
            const bag = record.bag as { timestamp: string; credential?: string };
            assert.equal(bag.timestamp, fixedTs);
            assert.equal(bag.credential, adminCredential);
        }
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

        await createCategory('work', deps, { id: 'cat-work', credential: adminCredential });
        const result = await createTodo('keep me', 'cat-work', undefined, 'admin', deps, {
            id: 'todo-keep',
            credential: adminCredential
        });
        assert.equal(result.todo.id, 'todo-keep');
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 1);

        await new Promise((resolve) => setImmediate(resolve));
        assert.equal((await sqlite.lookups.itemsByCategory('cat-work')).length, 1);
        assert.ok(journalStages(sqlite.db, 'notifyTodoCreated').includes('failed'));
    });
});
