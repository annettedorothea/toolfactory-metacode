import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTodoTestHarness } from '../../generated/todo/test/todoTestHarness.js';

describe('createTodo', () => {
    it('success: return, effects, journal stages, trigger', async () => {
        const ctx = createTodoTestHarness({ categories: ['inbox'] });

        const result = await ctx.createTodo('buy milk', 'inbox');

        assert.equal(result.todo.description, 'buy milk');
        assert.equal(result.todo.done, false);
        assert.ok(result.todo.id);
        assert.ok(result.todo.createdAt);

        assert.equal(ctx.effects.calls.addTodo.length, 1);
        const addArgs = ctx.effects.calls.addTodo[0]!;
        assert.equal(addArgs.description, 'buy milk');
        assert.equal(addArgs.categoryId, 'inbox');
        assert.equal(addArgs.done, false);
        assert.equal(addArgs.id, result.todo.id);

        assert.equal(ctx.effects.calls.markTodoCreated, 1);
        assert.deepEqual(ctx.journalStages('createTodo'), ['init', 'choose', 'effect']);
        assert.deepEqual(ctx.journalStages('notifyCreated'), ['init', 'choose', 'effect']);
    });

    it('exception: no effects, no trigger, no effect journal', async () => {
        const ctx = createTodoTestHarness();

        await assert.rejects(() => ctx.createTodo('orphan', 'missing'), /Unknown category/);

        assert.equal(ctx.effects.calls.addTodo.length, 0);
        assert.equal(ctx.effects.calls.markTodoCreated, 0);
        assert.deepEqual(
            ctx.journal.records.map((r) => ({ op: r.operation, stage: r.stage, error: !!r.error })),
            [
                { op: 'createTodo', stage: 'init', error: false },
                { op: 'createTodo', stage: 'choose', error: true }
            ]
        );
    });
});
