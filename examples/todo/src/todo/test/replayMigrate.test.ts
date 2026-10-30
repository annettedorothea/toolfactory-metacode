import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    clearProjection,
    openTodoDb,
    readJournal
} from '../../adapters/sqlite/todoDb.js';
import type { CreateTodoBagV1 } from '../../generated/todo/todoTypes.js';
import { createCategory } from '../../generated/todo/commands/createCategory.js';
import { createTodo } from '../../generated/todo/commands/createTodo.js';
import { listTodos } from '../../generated/todo/queries/listTodos.js';
import { MODULE_VERSION } from '../../generated/todo/todoTypes.js';
import { replayBeforeEffects } from '../../generated/todo/replay.js';

describe('replay + migrate', () => {
    it('rebuilds projection from v1 beforeEffects bags', async () => {
        const { db, lookups, effects, gateways, journal } = openTodoDb();
        const deps = { lookups, effects, gateways, journal };

        const v1Bags: CreateTodoBagV1[] = [
            {
                id: 'req-1',
                timestamp: '2024-01-01T00:00:00.000Z',
                version: 'v1',
                description: 'milk',
                todoId: 'todo-1',
                createdAt: '2024-01-01T00:00:01.000Z',
                done: false
            },
            {
                id: 'req-2',
                timestamp: '2024-01-01T00:00:02.000Z',
                version: 'v1',
                description: 'bread',
                todoId: 'todo-2',
                createdAt: '2024-01-01T00:00:03.000Z',
                done: false
            }
        ];

        for (const bag of v1Bags) {
            db.prepare(
                `INSERT INTO journal (stage, module, command, version, bag, outcome, error)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
            ).run(
                'beforeEffects',
                'todo',
                'createTodo',
                'v1',
                JSON.stringify(bag),
                'success',
                null
            );
        }

        clearProjection(db);
        await replayBeforeEffects(readJournal(db), effects);

        const uncategorized = await listTodos(undefined, { lookups });
        assert.equal(uncategorized.items.length, 2);
        assert.deepEqual(
            uncategorized.items.map((i) => i.description).sort(),
            ['bread', 'milk']
        );
        assert.equal(uncategorized.items.every((i) => i.categoryId === undefined), true);

        await createCategory('inbox', 'Inbox', deps);
        await createTodo('eggs', 'inbox', deps);

        const inbox = await listTodos('inbox', { lookups });
        assert.equal(inbox.items.length, 1);
        assert.equal(inbox.items[0]?.description, 'eggs');
        assert.equal(inbox.items[0]?.categoryId, 'inbox');

        const stillUncategorized = await listTodos(undefined, { lookups });
        assert.equal(stillUncategorized.items.length, 2);

        const createTodoWrites = readJournal(db).filter(
            (r) => r.command === 'createTodo' && r.stage === 'beforeEffects' && !r.error
        );
        const liveWrite = createTodoWrites.find((r) => r.version === MODULE_VERSION);
        assert.ok(liveWrite);
        assert.equal(liveWrite.version, 'v2');
    });
});
