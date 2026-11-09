import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditCategoryBag, EditCategoryOutcome } from './todoClientTypes.js';

export interface EditCategoryFunctions {
    resolve(bag: EditCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditCategoryOutcome>
}
