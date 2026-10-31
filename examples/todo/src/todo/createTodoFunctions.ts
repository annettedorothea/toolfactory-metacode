import { invalid } from '../generated/utils/domainError.js';
import { now } from '../generated/utils/now.js';
import { uuid } from '../generated/utils/uuid.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async pinCreatedDateTime(_bag, _lookups) {
        return now();
    },

    async pinTodoId(bag, _lookups) {
        return bag.requestedId ?? uuid();
    },

    async resolve(bag, lookups, _gateways) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        bag.done = false;
        return 'success';
    }
};
