import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoClientTypes.js';

export interface CreateTodoFunctions {
    resolve(bag: CreateTodoBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<CreateTodoOutcome>
}
