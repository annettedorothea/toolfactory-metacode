import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { UpdateCategoryBag, UpdateCategoryOutcome } from './todoTypes.js';

export interface UpdateCategoryFunctions {
    resolve(bag: UpdateCategoryBag, lookups: TodoLookups, gateways: TodoGateways): Promise<UpdateCategoryOutcome>
}
