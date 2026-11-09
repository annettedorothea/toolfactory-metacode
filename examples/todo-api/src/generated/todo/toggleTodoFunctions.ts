import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoTypes.js';

export interface ToggleTodoFunctions {
    resolve(bag: ToggleTodoBag, lookups: TodoLookups, gateways: TodoGateways): Promise<ToggleTodoOutcome>
}
