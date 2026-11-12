import type { TodoClientLookups } from './todoClientLookups.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoClientTypes.js';

export interface ClearDoneFunctions {
    resolveOutcome(bag: ClearDoneBag, lookups: TodoClientLookups): Promise<ClearDoneOutcome>
}
