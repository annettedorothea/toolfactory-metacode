import type { TodoClientLookups } from './todoClientLookups.js';
import type { InitBag, InitOutcome } from './todoClientTypes.js';

export interface InitFunctions {
    resolveOutcome(bag: InitBag, lookups: TodoClientLookups): Promise<InitOutcome>
}
