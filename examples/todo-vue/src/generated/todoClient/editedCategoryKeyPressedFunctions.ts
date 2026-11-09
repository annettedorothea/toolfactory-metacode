import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './todoClientTypes.js';

export interface EditedCategoryKeyPressedFunctions {
    resolve(bag: EditedCategoryKeyPressedBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<EditedCategoryKeyPressedOutcome>
}
