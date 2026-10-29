import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTodoTestHarness } from '../../generated/todo/test/todoTestHarness.js';

describe('listTodos', () => {
    it('return items, no journal, uses views', async () => {
        const ctx = createTodoTestHarness({ categories: ['inbox'] });

        await ctx.createTodo('a', 'inbox');
        ctx.clearJournal();

        const listed = await ctx.listTodos('inbox');
        assert.equal(listed.items.length, 1);
        assert.equal(listed.items[0]?.description, 'a');
        assert.equal(ctx.store.items.length, 1);
        assert.equal(ctx.journal.records.length, 0);
    });
});
