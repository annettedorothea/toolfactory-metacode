import type { EditedCategoryChangedFunctions } from '../generated/categories/editedCategoryChangedFunctions.js';

export const editedCategoryChangedFunctions: EditedCategoryChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
