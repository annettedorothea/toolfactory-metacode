import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './todoClientTypes.js';

export interface NewCategoryKeyPressedFunctions {
    resolve(bag: NewCategoryKeyPressedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<NewCategoryKeyPressedOutcome>
}
