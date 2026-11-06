import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoTypes.js';

export interface ClearDoneFunctions {
    resolve(bag: ClearDoneBag, lookups: TodoLookups, gateways: TodoGateways): Promise<ClearDoneOutcome>
}
