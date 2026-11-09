import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditedCategoryChangedBag, EditedCategoryChangedOutcome } from './todoClientTypes.js';

export interface EditedCategoryChangedFunctions {
    resolveOutcome(bag: EditedCategoryChangedBag, lookups: TodoClientLookups): Promise<EditedCategoryChangedOutcome>
}
