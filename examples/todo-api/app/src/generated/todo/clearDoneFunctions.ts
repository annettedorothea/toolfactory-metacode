import type { ClearDoneBag } from './todoTypes.js';

export interface ClearDoneFunctions {
    ensureCategoryPresent(bag: ClearDoneBag): Promise<void>
}
