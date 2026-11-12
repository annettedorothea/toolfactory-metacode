import type { TodoLookups } from './todoLookups.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoTypes.js';

export interface ClearDoneFunctions {
    resolveOutcome(bag: ClearDoneBag, lookups: TodoLookups): Promise<ClearDoneOutcome>
}
