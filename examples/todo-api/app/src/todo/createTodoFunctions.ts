import { invalid } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';
import { requireDueDate } from './dueDate.js';
import { requireText } from './requiredText.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async ensureCategoryPresent(bag) {
        requireText(bag, bag.description, 'description');
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    },
    async ensureDueDateValid(bag) {
        requireDueDate(bag, bag.dueDate);
    }
};
