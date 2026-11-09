import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { DeleteCategoryBag, DeleteCategoryOutcome } from './todoTypes.js';

export interface DeleteCategoryFunctions {
    resolve(bag: DeleteCategoryBag, lookups: TodoLookups, gateways: TodoGateways): Promise<DeleteCategoryOutcome>
}
