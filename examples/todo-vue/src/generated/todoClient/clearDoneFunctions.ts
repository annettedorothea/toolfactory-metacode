import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoClientTypes.js';

export interface ClearDoneFunctions {
    resolve(bag: ClearDoneBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<ClearDoneOutcome>
}
