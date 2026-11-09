import type { TodoClientLookups } from './todoClientLookups.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from './todoClientTypes.js';

export interface RenameCategoryFunctions {
    resolveOutcome(bag: RenameCategoryBag, lookups: TodoClientLookups): Promise<RenameCategoryOutcome>
}
