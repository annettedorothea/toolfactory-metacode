import { invalid } from '../generated/utils/domainError.js';
import type { ToggleAllFunctions } from '../generated/todo/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async setDone(bag, lookups) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        const todos = await lookups.todosByCategory(bag.categoryId);
        const allDone = todos.every((todo) => todo.done);
        bag.done = !allDone;
    },
    async setIds(bag, lookups) {
        const todos = await lookups.todosByCategory(bag.categoryId);
        const allDone = todos.every((todo) => todo.done);
        bag.ids = (allDone ? todos : todos.filter((todo) => !todo.done)).map((todo) => todo.id);
    },
    async setUpdatedDateTime(bag, _lookups) {
        bag.updatedDateTime = bag.timestamp;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
