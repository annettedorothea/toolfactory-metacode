import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoTypes.js';

export interface DeleteTodoFunctions {
    resolve(bag: DeleteTodoBag, lookups: TodoLookups, gateways: TodoGateways): Promise<DeleteTodoOutcome>
}
