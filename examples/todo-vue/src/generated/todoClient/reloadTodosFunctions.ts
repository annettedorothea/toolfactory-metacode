import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from './todoClientTypes.js';

export interface ReloadTodosFunctions {
    resolve(bag: ReloadTodosBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<ReloadTodosOutcome>
}
