import { invalid } from '../generated/utils/domainError.js';
import { now } from '../generated/utils/now.js';
import type { ToggleAllFunctions } from '../generated/todo/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async pinUpdatedDateTime(_bag, _lookups) {
        return now();
    },

    async resolve(bag, lookups, _gateways) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        const todos = await lookups.todosByCategory(bag.categoryId);
        const allDone = todos.every((todo) => todo.done);
        bag.done = !allDone;
        bag.ids = (allDone ? todos : todos.filter((todo) => !todo.done)).map((todo) => todo.id);
        return 'success';
    }
};
