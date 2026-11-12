import type { CategoriesLookups } from './categoriesLookups.js';
import type { EditCategoryBag, EditCategoryOutcome } from './categoriesTypes.js';

export interface EditCategoryFunctions {
    resolveOutcome(bag: EditCategoryBag, lookups: CategoriesLookups): Promise<EditCategoryOutcome>
}
