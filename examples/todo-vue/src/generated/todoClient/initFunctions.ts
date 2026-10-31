import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { InitBag, InitOutcome } from './todoClientTypes.js';

export interface InitFunctions {
    resolve(bag: InitBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<InitOutcome>
}
