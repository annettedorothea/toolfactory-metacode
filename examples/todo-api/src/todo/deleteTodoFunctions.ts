import type { DeleteTodoFunctions } from '../generated/todo/deleteTodoFunctions.js';

export const deleteTodoFunctions: DeleteTodoFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
