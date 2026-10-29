import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTodoTestHarness } from '../../generated/todo/test/todoTestHarness.js';

describe('notifyCreated', () => {
    it('runs effect and journal stages', async () => {
        const ctx = createTodoTestHarness();

        await ctx.notifyCreated();

        assert.equal(ctx.effects.calls.markTodoCreated, 1);
        assert.deepEqual(ctx.journalStages('notifyCreated'), ['init', 'choose', 'effect']);
    });
});
