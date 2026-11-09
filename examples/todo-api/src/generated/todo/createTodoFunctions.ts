import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';

export interface CreateTodoFunctions {
    resolve(bag: CreateTodoBag, lookups: TodoLookups, gateways: TodoGateways): Promise<CreateTodoOutcome>
}
