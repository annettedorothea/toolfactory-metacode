import { conflict } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolveOutcome(bag, lookups) {
        if (await lookups.hasCategoryName(bag.name)) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
        return 'success';
    }
};
