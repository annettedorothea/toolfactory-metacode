import { invalid } from '../generated/utils/domainError.js';
import type { UpdateTodoFunctions } from '../generated/todo/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async resolve(bag, lookups, _gateways) {
        if (!(await lookups.hasTodo(bag.todoId))) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
        bag.updatedDateTime = bag.timestamp;
        return 'success';
    }
};
