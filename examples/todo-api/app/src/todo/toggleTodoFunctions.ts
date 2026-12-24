import { invalid } from '../generated/utils/domainError.js';
import type { ToggleTodoFunctions } from '../generated/todo/toggleTodoFunctions.js';
import { requireTodoAccess } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async ensureTodoPresent(bag) {
        requireText(bag, bag.todoId, 'todoId');
        if (!bag.todoExists) {
            invalid(bag, `todo with id ${bag.todoId} does not exist.`);
        }
    },
    async ensureCanMutate(bag) {
        requireTodoAccess(bag, bag.foundTodo?.todo?.assignee);
    },
    async computeDone(bag) {
        bag.done = !bag.currentlyDone;
    }
};
