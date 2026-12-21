import type { EditTodoFunctions } from '../generated/todos/editTodoFunctions.js';

export const editTodoFunctions: EditTodoFunctions = {
    async computeDueDate(bag) {
        bag.dueDate = bag.todo?.dueDate ?? '';
    }
};
