import type { EditedTodoChangedFunctions } from '../generated/todoClient/editedTodoChangedFunctions.js';

export const editedTodoChangedFunctions: EditedTodoChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
