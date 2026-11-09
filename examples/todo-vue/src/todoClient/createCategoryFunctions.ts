import type { CreateCategoryFunctions } from '../generated/todoClient/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.name.trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
