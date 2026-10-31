import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todoClientTypes.js';

export interface NewTodoKeyPressedFunctions {
    resolve(bag: NewTodoKeyPressedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<NewTodoKeyPressedOutcome>
}
