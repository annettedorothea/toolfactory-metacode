import type { CategoriesLookups } from './categoriesLookups.js';
import type { EditedCategoryChangedBag, EditedCategoryChangedOutcome } from './categoriesTypes.js';

export interface EditedCategoryChangedFunctions {
    resolveOutcome(bag: EditedCategoryChangedBag, lookups: CategoriesLookups): Promise<EditedCategoryChangedOutcome>
}
