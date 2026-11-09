import type { NewTodoDueDateChangedFunctions } from '../generated/todoClient/newTodoDueDateChangedFunctions.js';

export const newTodoDueDateChangedFunctions: NewTodoDueDateChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
