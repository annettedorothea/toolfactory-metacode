import type { NewCategoryChangedFunctions } from '../generated/categories/newCategoryChangedFunctions.js';

export const newCategoryChangedFunctions: NewCategoryChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
