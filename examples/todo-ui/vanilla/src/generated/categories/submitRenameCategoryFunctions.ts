import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from './categoriesTypes.js';

export interface SubmitRenameCategoryFunctions {
    computeCategoryName(bag: SubmitRenameCategoryBag): Promise<void>
    resolveOutcome(bag: SubmitRenameCategoryBag): Promise<SubmitRenameCategoryOutcome>
}
