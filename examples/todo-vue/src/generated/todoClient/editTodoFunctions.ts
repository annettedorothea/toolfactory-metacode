import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditTodoBag, EditTodoOutcome } from './todoClientTypes.js';

export interface EditTodoFunctions {
    resolve(bag: EditTodoBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditTodoOutcome>
}
