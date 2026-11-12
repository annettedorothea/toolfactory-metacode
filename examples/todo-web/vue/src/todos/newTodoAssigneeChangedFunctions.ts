import type { NewTodoAssigneeChangedFunctions } from '../generated/todos/newTodoAssigneeChangedFunctions.js';

export const newTodoAssigneeChangedFunctions: NewTodoAssigneeChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
