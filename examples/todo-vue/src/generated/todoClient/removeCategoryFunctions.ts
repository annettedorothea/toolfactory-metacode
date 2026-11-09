import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from './todoClientTypes.js';

export interface RemoveCategoryFunctions {
    resolve(bag: RemoveCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<RemoveCategoryOutcome>
}
