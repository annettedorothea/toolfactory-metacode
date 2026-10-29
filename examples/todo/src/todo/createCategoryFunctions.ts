import type { CreateCategoryFunctions } from '../generated/todo/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async choose(_bag, _views) {
        return 'success';
    }
};
