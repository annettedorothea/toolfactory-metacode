import { invalid } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async pinCreatedDateTime(bag, _lookups) {
        return bag.timestamp;
    },

    async pinTodoId(bag, _lookups) {
        return bag.requestedId ?? bag.id;
    },

    async resolve(bag, lookups, _gateways) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        bag.done = false;
        return 'success';
    }
};
