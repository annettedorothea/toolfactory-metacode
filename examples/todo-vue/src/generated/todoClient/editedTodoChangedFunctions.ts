import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todoClientTypes.js';

export interface EditedTodoChangedFunctions {
    resolve(bag: EditedTodoChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditedTodoChangedOutcome>
}
