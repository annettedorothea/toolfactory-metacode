import type { TodoClientLookups } from './todoClientLookups.js';
import type { NewCategoryChangedBag, NewCategoryChangedOutcome } from './todoClientTypes.js';

export interface NewCategoryChangedFunctions {
    resolveOutcome(bag: NewCategoryChangedBag, lookups: TodoClientLookups): Promise<NewCategoryChangedOutcome>
}
