import type { CreateCategoryBag } from './todoTypes.js';

export interface CreateCategoryFunctions {
    ensureCanCreate(bag: CreateCategoryBag): Promise<void>
}
