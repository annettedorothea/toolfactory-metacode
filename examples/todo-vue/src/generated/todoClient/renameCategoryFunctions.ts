import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from './todoClientTypes.js';

export interface RenameCategoryFunctions {
    resolve(bag: RenameCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<RenameCategoryOutcome>
}
