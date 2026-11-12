import type { CommonsLookups } from './commonsLookups.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from './commonsTypes.js';

export interface SelectCategoryFunctions {
    resolveOutcome(bag: SelectCategoryBag, lookups: CommonsLookups): Promise<SelectCategoryOutcome>
}
