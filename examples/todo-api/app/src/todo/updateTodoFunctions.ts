import { invalid } from '../generated/utils/domainError.js';
import type { UpdateTodoFunctions } from '../generated/todo/updateTodoFunctions.js';
import { requireText } from './requiredText.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async ensureTodoPresent(bag) {
        requireText(bag, bag.todoId, 'todoId');
        requireText(bag, bag.description, 'description');
        if (!bag.todoExists) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
    }
};
