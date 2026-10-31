import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

const duplicateCategory =
    'org.sqlite.SQLiteException: [SQLITE_CONSTRAINT_PRIMARYKEY] A PRIMARY KEY constraint failed (UNIQUE constraint failed: category.categoryid)';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolve(bag, lookups, _gateways) {
        if (await lookups.hasCategory(bag.categoryId)) {
            throw new Error(duplicateCategory);
        }
        return 'success';
    }
};
