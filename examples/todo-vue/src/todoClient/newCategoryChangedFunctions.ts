import type { NewCategoryChangedFunctions } from '../generated/todoClient/newCategoryChangedFunctions.js';

export const newCategoryChangedFunctions: NewCategoryChangedFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
