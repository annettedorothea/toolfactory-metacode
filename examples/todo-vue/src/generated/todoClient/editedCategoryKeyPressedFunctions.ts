import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './todoClientTypes.js';

export interface EditedCategoryKeyPressedFunctions {
    resolveOutcome(bag: EditedCategoryKeyPressedBag, lookups: TodoClientLookups): Promise<EditedCategoryKeyPressedOutcome>
}
