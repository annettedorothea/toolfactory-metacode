import type { EditedCategoryChangedFunctions } from '../generated/todoClient/editedCategoryChangedFunctions.js';

export const editedCategoryChangedFunctions: EditedCategoryChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
