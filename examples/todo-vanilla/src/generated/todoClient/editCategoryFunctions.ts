import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditCategoryBag, EditCategoryOutcome } from './todoClientTypes.js';

export interface EditCategoryFunctions {
    resolveOutcome(bag: EditCategoryBag, lookups: TodoClientLookups): Promise<EditCategoryOutcome>
}
