import type { EditCategoryFunctions } from '../generated/todoClient/editCategoryFunctions.js';

export const editCategoryFunctions: EditCategoryFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
