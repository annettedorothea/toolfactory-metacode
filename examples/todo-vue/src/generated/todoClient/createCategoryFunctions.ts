import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoClientTypes.js';

export interface CreateCategoryFunctions {
    resolve(bag: CreateCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<CreateCategoryOutcome>
}
