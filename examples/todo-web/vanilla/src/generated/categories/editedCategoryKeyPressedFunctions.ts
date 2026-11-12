import type { CategoriesLookups } from './categoriesLookups.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './categoriesTypes.js';

export interface EditedCategoryKeyPressedFunctions {
    resolveOutcome(bag: EditedCategoryKeyPressedBag, lookups: CategoriesLookups): Promise<EditedCategoryKeyPressedOutcome>
}
