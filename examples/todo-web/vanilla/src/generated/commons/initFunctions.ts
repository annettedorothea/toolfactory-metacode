import type { CommonsLookups } from './commonsLookups.js';
import type { InitBag, InitOutcome } from './commonsTypes.js';

export interface InitFunctions {
    resolveOutcome(bag: InitBag, lookups: CommonsLookups): Promise<InitOutcome>
}
