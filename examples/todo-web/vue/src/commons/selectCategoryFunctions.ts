import type { SelectCategoryFunctions } from '../generated/commons/selectCategoryFunctions.js';

export const selectCategoryFunctions: SelectCategoryFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
