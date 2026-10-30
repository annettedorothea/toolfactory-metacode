import { now } from '../generated/utils/now.js';
import { uuid } from '../generated/utils/uuid.js';
import { missing } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async pinCreatedAt(_bag, _lookups) {
        return now();
    },

    async pinTodoId(_bag, _lookups) {
        return uuid();
    },

    async choose(bag, lookups, _gateways) {
        if (bag.categoryId !== undefined && !(await lookups.hasCategory(bag.categoryId))) {
            missing(bag, `Unknown category '${bag.categoryId}'`);
        }
        bag.done = false;
        return 'success';
    }
};
