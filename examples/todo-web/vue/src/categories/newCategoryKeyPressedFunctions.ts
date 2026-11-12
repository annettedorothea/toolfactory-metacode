import type { NewCategoryKeyPressedFunctions } from '../generated/categories/newCategoryKeyPressedFunctions.js';

export const newCategoryKeyPressedFunctions: NewCategoryKeyPressedFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.keyCode === 13) {
            return 'enter';
        }
        if (bag.keyCode === 27) {
            return 'esc';
        }
        return 'other';
    }
};
