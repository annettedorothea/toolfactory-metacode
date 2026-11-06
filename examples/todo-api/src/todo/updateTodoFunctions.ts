import type { UpdateTodoFunctions } from '../generated/todo/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async pinUpdatedDateTime(bag, _lookups) {
        return bag.timestamp;
    },

    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
