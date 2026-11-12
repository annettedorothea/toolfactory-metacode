import { invalid } from '../generated/utils/domainError.js';
import type { UpdateTodoFunctions } from '../generated/todo/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async setUpdatedDateTime(bag, _lookups) {
        bag.updatedDateTime = bag.timestamp;
    },
    async resolveOutcome(bag, lookups) {
        if (!(await lookups.hasTodo(bag.todoId))) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
        return 'success';
    }
};
