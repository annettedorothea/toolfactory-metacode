import { invalid } from '../generated/utils/domainError.js';
import type { ToggleTodoFunctions } from '../generated/todo/toggleTodoFunctions.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async ensureTodoPresent(bag) {
        if (!bag.todoExists) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
    },
    async computeDone(bag) {
        bag.done = !bag.currentlyDone;
    }
};
