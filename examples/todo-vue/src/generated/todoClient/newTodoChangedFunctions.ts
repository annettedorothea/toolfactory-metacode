import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todoClientTypes.js';

export interface NewTodoChangedFunctions {
    resolve(bag: NewTodoChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<NewTodoChangedOutcome>
}
