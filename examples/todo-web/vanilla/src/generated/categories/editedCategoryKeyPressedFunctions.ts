import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './categoriesTypes.js';

export interface EditedCategoryKeyPressedFunctions {
    resolveOutcome(bag: EditedCategoryKeyPressedBag): Promise<EditedCategoryKeyPressedOutcome>
}
