import { conflict, unauthenticated } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolveOutcome(bag, lookups) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        if (await lookups.hasCategoryName(bag.name)) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
        return 'success';
    }
};
