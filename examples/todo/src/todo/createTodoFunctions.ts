import { now } from '../generated/utils/now.js';
import { uuid } from '../generated/utils/uuid.js';
import { missing } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async pinCreatedAt(_bag, _views) {
        return now();
    },

    async pinTodoId(_bag, _views) {
        return uuid();
    },

    async choose(bag, views) {
        if (bag.categoryId !== undefined && !(await views.hasCategory(bag.categoryId))) {
            missing(bag, `Unknown category '${bag.categoryId}'`);
        }
        bag.done = false;
        return 'success';
    }
};
