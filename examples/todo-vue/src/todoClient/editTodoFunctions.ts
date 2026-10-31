import type { EditTodoFunctions } from '../generated/todoClient/editTodoFunctions.js';

export const editTodoFunctions: EditTodoFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
