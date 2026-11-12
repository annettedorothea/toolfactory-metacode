import type { CommonsLookups } from './commonsLookups.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './commonsTypes.js';

export interface ChangeFilterFunctions {
    resolveOutcome(bag: ChangeFilterBag, lookups: CommonsLookups): Promise<ChangeFilterOutcome>
}
