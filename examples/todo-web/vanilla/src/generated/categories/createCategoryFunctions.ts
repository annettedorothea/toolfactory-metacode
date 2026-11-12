import type { CategoriesLookups } from './categoriesLookups.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './categoriesTypes.js';

export interface CreateCategoryFunctions {
    resolveOutcome(bag: CreateCategoryBag, lookups: CategoriesLookups): Promise<CreateCategoryOutcome>
}
