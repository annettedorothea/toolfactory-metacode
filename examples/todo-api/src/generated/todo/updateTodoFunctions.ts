import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoTypes.js';

export interface UpdateTodoFunctions {
    pinUpdatedDateTime(bag: UpdateTodoBag, lookups: TodoLookups): Promise<string>
    resolve(bag: UpdateTodoBag, lookups: TodoLookups, gateways: TodoGateways): Promise<UpdateTodoOutcome>
}
