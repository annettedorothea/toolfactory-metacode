import type { DeleteTodoFunctions } from '../generated/todo/deleteTodoFunctions.js';
import { requireClaims, requireTodoAccess } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const deleteTodoFunctions: DeleteTodoFunctions = {
    async ensureCanDelete(bag) {
        requireText(bag, bag.todoId, 'todoId');
        requireClaims(bag);
        if (bag.foundTodo?.found) {
            requireTodoAccess(bag, bag.foundTodo.todo?.assignee);
        }
    }
};
