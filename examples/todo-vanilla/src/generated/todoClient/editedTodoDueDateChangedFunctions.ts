import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditedTodoDueDateChangedBag, EditedTodoDueDateChangedOutcome } from './todoClientTypes.js';

export interface EditedTodoDueDateChangedFunctions {
    resolveOutcome(bag: EditedTodoDueDateChangedBag, lookups: TodoClientLookups): Promise<EditedTodoDueDateChangedOutcome>
}
