import type { TodoGateways } from './todoGateways.js';
import type { TodoLookups } from './todoLookups.js';
import type { GetAllTodosBag } from './todoTypes.js';

export interface GetAllTodosFunctions {
    query(bag: GetAllTodosBag, lookups: TodoLookups, gateways: TodoGateways): Promise<void>
}
