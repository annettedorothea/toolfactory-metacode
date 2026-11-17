import { invalid } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async ensureCategoryPresent(bag) {
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    }
};
