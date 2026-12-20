import { conflict, unauthenticated } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';
import { requireText } from './requiredText.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async ensureCanCreate(bag) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        requireText(bag, bag.name, 'name');
        if (bag.nameTaken) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
    }
};
