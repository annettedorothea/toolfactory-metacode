import type { NewTodoChangedFunctions } from '../generated/todoClient/newTodoChangedFunctions.js';

export const newTodoChangedFunctions: NewTodoChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
