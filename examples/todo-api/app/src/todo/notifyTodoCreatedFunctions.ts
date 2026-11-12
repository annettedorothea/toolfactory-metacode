import type { NotifyTodoCreatedFunctions } from '../generated/todo/notifyTodoCreatedFunctions.js';

export const notifyTodoCreatedFunctions: NotifyTodoCreatedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
