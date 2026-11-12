import type { RenameCategoryFunctions } from '../generated/todoClient/renameCategoryFunctions.js';

export const renameCategoryFunctions: RenameCategoryFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.name.trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
