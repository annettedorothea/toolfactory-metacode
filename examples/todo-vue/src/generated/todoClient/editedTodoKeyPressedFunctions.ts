import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todoClientTypes.js';

export interface EditedTodoKeyPressedFunctions {
    resolve(bag: EditedTodoKeyPressedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditedTodoKeyPressedOutcome>
}
