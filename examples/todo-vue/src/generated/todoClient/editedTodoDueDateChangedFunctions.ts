import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditedTodoDueDateChangedBag, EditedTodoDueDateChangedOutcome } from './todoClientTypes.js';

export interface EditedTodoDueDateChangedFunctions {
    resolve(bag: EditedTodoDueDateChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditedTodoDueDateChangedOutcome>
}
