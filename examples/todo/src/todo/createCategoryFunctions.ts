import { conflict } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async choose(bag, lookups, _gateways) {
        if (await lookups.hasCategoryDescription(bag.description)) {
            conflict(bag, `Category description '${bag.description}' already exists`);
        }
        return 'success';
    }
};
