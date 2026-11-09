import type { TodoClientLookups } from './todoClientLookups.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './todoClientTypes.js';

export interface NewCategoryKeyPressedFunctions {
    resolveOutcome(bag: NewCategoryKeyPressedBag, lookups: TodoClientLookups): Promise<NewCategoryKeyPressedOutcome>
}
