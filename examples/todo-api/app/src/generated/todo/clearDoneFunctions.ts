import type { ClearDoneBag } from './todoTypes.js';

export interface ClearDoneFunctions {
    ensureCategoryPresent(bag: ClearDoneBag): Promise<void>
    ensureCanClear(bag: ClearDoneBag): Promise<void>
    computeAssignee(bag: ClearDoneBag): Promise<void>
}
