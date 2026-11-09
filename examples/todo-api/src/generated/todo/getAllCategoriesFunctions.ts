import type { TodoGateways } from './todoGateways.js';
import type { TodoLookups } from './todoLookups.js';
import type { GetAllCategoriesBag } from './todoTypes.js';

export interface GetAllCategoriesFunctions {
    query(bag: GetAllCategoriesBag, lookups: TodoLookups, gateways: TodoGateways): Promise<void>
}
