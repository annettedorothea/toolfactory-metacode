import type { RenameCategoryBag, RenameCategoryOutcome } from './categoriesTypes.js';

export interface RenameCategoryFunctions {
    resolveOutcome(bag: RenameCategoryBag): Promise<RenameCategoryOutcome>
}
