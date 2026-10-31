import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EnsureCategoryBag, EnsureCategoryOutcome } from './todoClientTypes.js';

export interface EnsureCategoryFunctions {
    resolve(bag: EnsureCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EnsureCategoryOutcome>
}
