import { now } from '../generated/utils/now.js';
import type { UpdateTodoFunctions } from '../generated/todo/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async pinUpdatedDateTime(_bag, _lookups) {
        return now();
    },

    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
