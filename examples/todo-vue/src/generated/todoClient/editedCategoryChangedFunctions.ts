import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditedCategoryChangedBag, EditedCategoryChangedOutcome } from './todoClientTypes.js';

export interface EditedCategoryChangedFunctions {
    resolve(bag: EditedCategoryChangedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditedCategoryChangedOutcome>
}
