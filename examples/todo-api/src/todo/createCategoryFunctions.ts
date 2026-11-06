import { conflict } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolve(bag, lookups, _gateways) {
        if (await lookups.hasCategory(bag.categoryId)) {
            conflict(bag, `category ${bag.categoryId} already exists.`);
        }
        return 'success';
    }
};
