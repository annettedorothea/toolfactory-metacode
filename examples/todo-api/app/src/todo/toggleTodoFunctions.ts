import { invalid } from '../generated/utils/domainError.js';
import type { ToggleTodoFunctions } from '../generated/todo/toggleTodoFunctions.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async setDone(bag, lookups) {
        if (!(await lookups.hasTodo(bag.todoId))) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
        bag.done = !(await lookups.isDone(bag.todoId));
    },
    async setUpdatedDateTime(bag, _lookups) {
        bag.updatedDateTime = bag.timestamp;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
