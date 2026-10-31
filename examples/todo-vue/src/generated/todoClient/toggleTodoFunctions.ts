import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoClientTypes.js';

export interface ToggleTodoFunctions {
    resolve(bag: ToggleTodoBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<ToggleTodoOutcome>
}
