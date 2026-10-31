import type { ChangeFilterFunctions } from '../generated/todoClient/changeFilterFunctions.js';

export const changeFilterFunctions: ChangeFilterFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
