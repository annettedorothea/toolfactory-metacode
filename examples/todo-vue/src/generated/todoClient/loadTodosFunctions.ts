import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { LoadTodosBag, LoadTodosOutcome } from './todoClientTypes.js';

export interface LoadTodosFunctions {
    resolve(bag: LoadTodosBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<LoadTodosOutcome>
}
