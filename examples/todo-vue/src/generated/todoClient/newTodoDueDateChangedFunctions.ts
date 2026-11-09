import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from './todoClientTypes.js';

export interface NewTodoDueDateChangedFunctions {
    resolve(bag: NewTodoDueDateChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<NewTodoDueDateChangedOutcome>
}
