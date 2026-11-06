import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoTypes.js';

export interface ToggleTodoFunctions {
    pinUpdatedDateTime(bag: ToggleTodoBag, lookups: TodoLookups): Promise<string>
    resolve(bag: ToggleTodoBag, lookups: TodoLookups, gateways: TodoGateways): Promise<ToggleTodoOutcome>
}
