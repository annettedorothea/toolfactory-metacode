import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { LoadAppBag, LoadAppOutcome } from './todoClientTypes.js';

export interface LoadAppFunctions {
    resolve(bag: LoadAppBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<LoadAppOutcome>
}
