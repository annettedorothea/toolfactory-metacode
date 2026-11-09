import { invalid } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async setDone(bag, _lookups) {
        bag.done = false;
    },
    async setCreatedDateTime(bag, _lookups) {
        bag.createdDateTime = bag.timestamp;
    },
    async resolveOutcome(bag, lookups) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        bag.description = bag.translation!.translatedText;
        return 'success';
    }
};
