import type { CommonsLookups } from './commonsLookups.js';
import type { LoadAppBag, LoadAppOutcome } from './commonsTypes.js';

export interface LoadAppFunctions {
    resolveOutcome(bag: LoadAppBag, lookups: CommonsLookups): Promise<LoadAppOutcome>
}
