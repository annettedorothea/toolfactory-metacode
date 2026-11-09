import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { NewCategoryChangedBag, NewCategoryChangedOutcome } from './todoClientTypes.js';

export interface NewCategoryChangedFunctions {
    resolve(bag: NewCategoryChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<NewCategoryChangedOutcome>
}
