import type { CategoriesLookups } from './categoriesLookups.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './categoriesTypes.js';

export interface NewCategoryKeyPressedFunctions {
    resolveOutcome(bag: NewCategoryKeyPressedBag, lookups: CategoriesLookups): Promise<NewCategoryKeyPressedOutcome>
}
