import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './categoriesTypes.js';

export interface NewCategoryKeyPressedFunctions {
    resolveOutcome(bag: NewCategoryKeyPressedBag): Promise<NewCategoryKeyPressedOutcome>
}
