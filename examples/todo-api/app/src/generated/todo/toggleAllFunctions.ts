import type { ToggleAllBag, ToggleAllOutcome } from './todoTypes.js';

export interface ToggleAllFunctions {
    ensureCategoryPresent(bag: ToggleAllBag): Promise<void>
    ensureCanToggle(bag: ToggleAllBag): Promise<void>
    computeAssignee(bag: ToggleAllBag): Promise<void>
    resolveOutcome(bag: ToggleAllBag): Promise<ToggleAllOutcome>
}
