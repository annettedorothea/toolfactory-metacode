import { now } from '../generated/utils/now.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    pinCreatedAt(_bag, _views) {
        return now();
    },

    choose(bag, views) {
        if (!views.hasCategory(bag.categoryId)) {
            throw new Error(`Unknown category '${bag.categoryId}'`);
        }
        bag.done = false;
        return 'success';
    }
};
