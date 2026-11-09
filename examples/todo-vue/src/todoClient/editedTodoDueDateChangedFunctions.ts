import type { EditedTodoDueDateChangedFunctions } from '../generated/todoClient/editedTodoDueDateChangedFunctions.js';

export const editedTodoDueDateChangedFunctions: EditedTodoDueDateChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
