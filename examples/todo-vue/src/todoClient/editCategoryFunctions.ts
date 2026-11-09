import type { EditCategoryFunctions } from '../generated/todoClient/editCategoryFunctions.js';

export const editCategoryFunctions: EditCategoryFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
