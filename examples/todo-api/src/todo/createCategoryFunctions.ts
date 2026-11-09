import { conflict } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolve(bag, lookups, _gateways) {
        if (await lookups.hasCategoryName(bag.name)) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
        return 'success';
    }
};
