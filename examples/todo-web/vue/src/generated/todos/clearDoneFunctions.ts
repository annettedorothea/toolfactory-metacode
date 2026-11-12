import type { TodosLookups } from './todosLookups.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todosTypes.js';

export interface ClearDoneFunctions {
    resolveOutcome(bag: ClearDoneBag, lookups: TodosLookups): Promise<ClearDoneOutcome>
}
