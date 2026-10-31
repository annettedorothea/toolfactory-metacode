import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { LoadTodosReadyBag, LoadTodosReadyOutcome } from './todoClientTypes.js';

export interface LoadTodosReadyFunctions {
    resolve(bag: LoadTodosReadyBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<LoadTodosReadyOutcome>
}
