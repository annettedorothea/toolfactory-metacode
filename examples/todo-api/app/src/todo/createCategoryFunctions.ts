import { conflict } from '../generated/utils/domainError.js';
import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';
import { requireAdmin } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async ensureCanCreate(bag) {
        requireAdmin(bag);
        requireText(bag, bag.name, 'name');
        if (bag.nameTaken) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
    }
};
