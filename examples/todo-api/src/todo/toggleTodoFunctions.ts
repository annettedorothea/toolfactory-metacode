import { invalid } from '../generated/utils/domainError.js';
import type { ToggleTodoFunctions } from '../generated/todo/toggleTodoFunctions.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async resolve(bag, lookups, _gateways) {
        if (!(await lookups.hasTodo(bag.todoId))) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
        bag.done = !(await lookups.isDone(bag.todoId));
        bag.updatedDateTime = bag.timestamp;
        return 'success';
    }
};
