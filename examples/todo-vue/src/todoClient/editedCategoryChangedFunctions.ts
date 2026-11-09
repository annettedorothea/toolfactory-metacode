import type { EditedCategoryChangedFunctions } from '../generated/todoClient/editedCategoryChangedFunctions.js';

export const editedCategoryChangedFunctions: EditedCategoryChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
