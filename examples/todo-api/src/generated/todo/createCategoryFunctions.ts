import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';

export interface CreateCategoryFunctions {
    resolve(bag: CreateCategoryBag, lookups: TodoLookups, gateways: TodoGateways): Promise<CreateCategoryOutcome>
}
