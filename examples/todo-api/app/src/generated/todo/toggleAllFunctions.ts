import type { ToggleAllBag, ToggleAllOutcome } from './todoTypes.js';

export interface ToggleAllFunctions {
    ensureCategoryPresent(bag: ToggleAllBag): Promise<void>
    resolveOutcome(bag: ToggleAllBag): Promise<ToggleAllOutcome>
}
