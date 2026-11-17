import { invalid } from '../generated/utils/domainError.js';
import type { ToggleAllFunctions } from '../generated/todo/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async ensureCategoryPresent(bag) {
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    },
    async resolveOutcome(bag) {
        const todos = bag.todos ?? [];
        if (todos.length > 0 && todos.every((todo) => todo.done)) {
            return 'reopenAll';
        }
        return 'completeOpen';
    }
};
