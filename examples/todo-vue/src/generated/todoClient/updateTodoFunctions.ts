import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoClientTypes.js';

export interface UpdateTodoFunctions {
    resolve(bag: UpdateTodoBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<UpdateTodoOutcome>
}
