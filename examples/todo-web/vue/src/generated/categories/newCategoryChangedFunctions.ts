import type { CategoriesLookups } from './categoriesLookups.js';
import type { NewCategoryChangedBag, NewCategoryChangedOutcome } from './categoriesTypes.js';

export interface NewCategoryChangedFunctions {
    resolveOutcome(bag: NewCategoryChangedBag, lookups: CategoriesLookups): Promise<NewCategoryChangedOutcome>
}
