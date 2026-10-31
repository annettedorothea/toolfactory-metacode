import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoClientTypes.js';

export interface DeleteTodoFunctions {
    resolve(bag: DeleteTodoBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<DeleteTodoOutcome>
}
