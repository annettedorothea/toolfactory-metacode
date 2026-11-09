import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from './todoClientTypes.js';

export interface SelectCategoryFunctions {
    resolve(bag: SelectCategoryBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<SelectCategoryOutcome>
}
